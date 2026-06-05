"""
Predictions API Router

Handles prediction job submission and result retrieval.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from pydantic import BaseModel

from database import get_db
from routers.auth import get_current_user, get_optional_user
from config import get_settings
from models.evo2_model import evo2_model
from models.variant_scorer import predict_pathogenicity, create_variant_window
from services.ucsc_service import get_ucsc_service
from services.clinvar_service import get_clinvar_service

router = APIRouter(prefix="/api", tags=["predictions"])
settings = get_settings()


class PredictRequest(BaseModel):
    variant_id: int
    window_size: int = 8192


class JobResponse(BaseModel):
    id: int
    variant_id: int
    status: str
    created_at: str
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    error_message: Optional[str] = None


class PredictionResponse(BaseModel):
    id: int
    variant_id: int
    job_id: int
    ref_score: float
    var_score: float
    delta_score: float
    pathogenicity_prediction: str
    confidence_score: float
    confidence_level: str
    processing_time_ms: Optional[int] = None
    model_version: str
    created_at: str


class ComparisonResponse(BaseModel):
    variant_id: int
    evo2_prediction: str
    evo2_confidence: float
    evo2_confidence_level: str
    clinvar_significance: Optional[str] = None
    clinvar_normalized: Optional[str] = None
    agreement: Optional[bool] = None
    comparison_note: Optional[str] = None


async def run_prediction_task(
    job_id: int,
    variant_id: int,
    chromosome: str,
    position: int,
    ref_allele: str,
    alt_allele: str,
    window_size: int,
    db_path: str
):
    """Background task to run EVO2 prediction."""
    import aiosqlite
    import time

    async with aiosqlite.connect(db_path) as db:
        try:
            # Mark job as running
            await db.execute(
                "UPDATE prediction_jobs SET status = 'running', started_at = CURRENT_TIMESTAMP WHERE id = ?",
                (job_id,)
            )
            await db.commit()

            start_time = time.time()

            # Fetch sequence from UCSC
            ucsc = get_ucsc_service()
            result = await ucsc.fetch_sequence_around_position(
                chromosome, position, window_size
            )

            if not result:
                raise ValueError("Failed to fetch reference sequence from UCSC")

            ref_sequence, window_start, window_end = result

            # Create variant window
            pos_in_window = position - 1 - window_start  # Convert to 0-based
            ref_window, var_window, _, _ = create_variant_window(
                ref_sequence, pos_in_window, ref_allele, alt_allele, window_size
            )

            # Score with EVO2
            scores = evo2_model.score_variant(ref_window, var_window, pos_in_window)

            # Predict pathogenicity
            pathogenicity = predict_pathogenicity(scores['delta_score'])

            processing_time = int((time.time() - start_time) * 1000)

            # Store prediction
            await db.execute(
                """
                INSERT INTO predictions (
                    job_id, variant_id, ref_score, var_score, delta_score,
                    pathogenicity_prediction, confidence_score, confidence_level,
                    window_start, window_end, processing_time_ms, model_version
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    job_id, variant_id,
                    scores['ref_score'], scores['var_score'], scores['delta_score'],
                    pathogenicity['prediction'],
                    pathogenicity['confidence_score'],
                    pathogenicity['confidence_level'],
                    window_start, window_end, processing_time,
                    evo2_model.model_name if evo2_model.is_ready else 'mock'
                )
            )

            # Mark job as completed
            await db.execute(
                "UPDATE prediction_jobs SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?",
                (job_id,)
            )
            await db.commit()

        except Exception as e:
            # Mark job as failed
            await db.execute(
                """
                UPDATE prediction_jobs
                SET status = 'failed', completed_at = CURRENT_TIMESTAMP, error_message = ?
                WHERE id = ?
                """,
                (str(e), job_id)
            )
            await db.commit()


@router.post("/predict", response_model=JobResponse, status_code=status.HTTP_202_ACCEPTED)
async def submit_prediction(
    request: PredictRequest,
    background_tasks: BackgroundTasks,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Submit a variant for EVO2 prediction.

    Creates a prediction job that runs in the background.
    """
    # Get variant
    cursor = await db.execute(
        "SELECT * FROM variants WHERE id = ?",
        (request.variant_id,)
    )
    variant = await cursor.fetchone()

    if not variant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Variant not found"
        )

    # Check for existing pending/running job
    cursor = await db.execute(
        """
        SELECT id FROM prediction_jobs
        WHERE variant_id = ? AND status IN ('pending', 'running')
        """,
        (request.variant_id,)
    )
    existing = await cursor.fetchone()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Prediction already in progress (job_id: {existing[0]})"
        )

    # Create job
    cursor = await db.execute(
        """
        INSERT INTO prediction_jobs (user_id, variant_id, window_size)
        VALUES (?, ?, ?)
        """,
        (current_user["id"], request.variant_id, request.window_size)
    )
    await db.commit()

    job_id = cursor.lastrowid

    # Schedule background task
    background_tasks.add_task(
        run_prediction_task,
        job_id,
        request.variant_id,
        variant[2],  # chromosome
        variant[3],  # position
        variant[4],  # ref_allele
        variant[5],  # alt_allele
        request.window_size,
        str(settings.database_path)
    )

    # Return job info
    cursor = await db.execute(
        "SELECT * FROM prediction_jobs WHERE id = ?",
        (job_id,)
    )
    job = await cursor.fetchone()

    return JobResponse(
        id=job[0],
        variant_id=job[2],
        status=job[3],
        created_at=job[6],
        started_at=job[7],
        completed_at=job[8],
        error_message=job[9]
    )


@router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job_status(
    job_id: int,
    db=Depends(get_db)
):
    """Get the status of a prediction job."""
    cursor = await db.execute(
        "SELECT * FROM prediction_jobs WHERE id = ?",
        (job_id,)
    )
    job = await cursor.fetchone()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )

    return JobResponse(
        id=job[0],
        variant_id=job[2],
        status=job[3],
        created_at=job[6],
        started_at=job[7],
        completed_at=job[8],
        error_message=job[9]
    )


@router.get("/jobs", response_model=list[JobResponse])
async def list_jobs(
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """List prediction jobs for the current user."""
    query = "SELECT * FROM prediction_jobs WHERE user_id = ?"
    params = [current_user["id"]]

    if status_filter:
        query += " AND status = ?"
        params.append(status_filter)

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])

    cursor = await db.execute(query, params)
    jobs = await cursor.fetchall()

    return [
        JobResponse(
            id=job[0],
            variant_id=job[2],
            status=job[3],
            created_at=job[6],
            started_at=job[7],
            completed_at=job[8],
            error_message=job[9]
        )
        for job in jobs
    ]


@router.get("/predictions/{variant_id}", response_model=PredictionResponse)
async def get_prediction(
    variant_id: int,
    db=Depends(get_db)
):
    """Get the prediction result for a variant."""
    cursor = await db.execute(
        """
        SELECT * FROM predictions
        WHERE variant_id = ?
        ORDER BY created_at DESC
        LIMIT 1
        """,
        (variant_id,)
    )
    prediction = await cursor.fetchone()

    if not prediction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No prediction found for this variant"
        )

    return PredictionResponse(
        id=prediction[0],
        job_id=prediction[1],
        variant_id=prediction[2],
        ref_score=prediction[3],
        var_score=prediction[4],
        delta_score=prediction[5],
        pathogenicity_prediction=prediction[6],
        confidence_score=prediction[7],
        confidence_level=prediction[8],
        processing_time_ms=prediction[12],
        model_version=prediction[13],
        created_at=prediction[14]
    )


@router.get("/compare/{variant_id}", response_model=ComparisonResponse)
async def compare_prediction(
    variant_id: int,
    db=Depends(get_db),
    clinvar_service=Depends(get_clinvar_service)
):
    """
    Compare EVO2 prediction with ClinVar classification.
    """
    # Get variant
    cursor = await db.execute(
        "SELECT * FROM variants WHERE id = ?",
        (variant_id,)
    )
    variant = await cursor.fetchone()

    if not variant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Variant not found"
        )

    # Get EVO2 prediction
    cursor = await db.execute(
        """
        SELECT pathogenicity_prediction, confidence_score, confidence_level
        FROM predictions WHERE variant_id = ?
        ORDER BY created_at DESC LIMIT 1
        """,
        (variant_id,)
    )
    prediction = await cursor.fetchone()

    if not prediction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No EVO2 prediction found for this variant"
        )

    evo2_pred = prediction[0]
    evo2_conf = prediction[1]
    evo2_level = prediction[2]

    # Try to get ClinVar data
    chromosome = variant[2]
    position = variant[3]

    clinvar_sig = None
    clinvar_norm = None
    agreement = None
    note = None

    # Check cache first
    cursor = await db.execute(
        "SELECT clinical_significance FROM clinvar_cache WHERE variant_id = ?",
        (variant_id,)
    )
    cached = await cursor.fetchone()

    if cached:
        clinvar_sig = cached[0]
    else:
        # Fetch from ClinVar
        var_ids = await clinvar_service.search_variant_by_position(chromosome, position)
        if var_ids:
            summary = await clinvar_service.get_variant_summary(var_ids[0])
            if summary:
                clinvar_sig = summary.get('clinical_significance')

                # Cache the result
                await db.execute(
                    """
                    INSERT OR REPLACE INTO clinvar_cache (variant_id, clinvar_id, clinical_significance)
                    VALUES (?, ?, ?)
                    """,
                    (variant_id, var_ids[0], clinvar_sig)
                )
                await db.commit()

    if clinvar_sig:
        clinvar_norm = clinvar_service.normalize_significance(clinvar_sig)

        # Determine agreement
        if clinvar_norm in ('pathogenic', 'benign'):
            agreement = (evo2_pred == clinvar_norm)
            if agreement:
                note = "EVO2 prediction agrees with ClinVar classification"
            else:
                note = "EVO2 prediction differs from ClinVar classification"
        elif clinvar_norm == 'uncertain':
            note = "ClinVar classification is uncertain (VUS)"
        elif clinvar_norm == 'conflicting':
            note = "ClinVar has conflicting interpretations"
    else:
        note = "No ClinVar classification found for this variant"

    return ComparisonResponse(
        variant_id=variant_id,
        evo2_prediction=evo2_pred,
        evo2_confidence=evo2_conf,
        evo2_confidence_level=evo2_level,
        clinvar_significance=clinvar_sig,
        clinvar_normalized=clinvar_norm,
        agreement=agreement,
        comparison_note=note
    )
