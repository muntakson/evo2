"""
Phage Genome Design API Router

Endpoints for bacteriophage genome generation and management.
"""
import logging
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse, StreamingResponse
import aiosqlite

from database import get_db
from workers.generation_worker import run_generation as run_generation_celery
from models.phage_schemas import (
    PhageProject,
    PhageProjectCreate,
    PhageProjectUpdate,
    GenerationJobCreate,
    GenerationJob,
    GenerationJobStatus,
    PhageSequence,
    PhageSequenceSummary,
    GeneAnnotation,
    FilterStatistics,
    ExportFormat,
    BatchExportRequest
)
from services.export import GenBankExporter

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/phage",
    tags=["phage"]
)


# ============================================================================
# Project Management
# ============================================================================

@router.post("/projects", response_model=PhageProject, status_code=status.HTTP_201_CREATED)
async def create_project(
    project: PhageProjectCreate,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Create a new phage design project."""
    try:
        # TODO: Get user_id from auth
        user_id = 1  # Default user for now

        cursor = await db.execute(
            """
            INSERT INTO phage_projects (
                user_id, name, description, template_phage, target_host, base_model, status
            ) VALUES (?, ?, ?, ?, ?, ?, 'created')
            """,
            (
                user_id,
                project.name,
                project.description,
                project.template_phage,
                project.target_host,
                project.base_model
            )
        )
        await db.commit()

        project_id = cursor.lastrowid

        # Fetch created project
        cursor = await db.execute(
            "SELECT * FROM phage_projects WHERE id = ?",
            (project_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Project not found after creation")

        return dict(row)

    except Exception as e:
        logger.error(f"Error creating project: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/projects", response_model=List[PhageProject])
async def list_projects(
    db: aiosqlite.Connection = Depends(get_db)
):
    """List all phage design projects."""
    try:
        # TODO: Filter by user_id from auth
        user_id = 1

        cursor = await db.execute(
            """
            SELECT * FROM phage_projects
            WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (user_id,)
        )
        rows = await cursor.fetchall()

        return [dict(row) for row in rows]

    except Exception as e:
        logger.error(f"Error listing projects: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/projects/{project_id}", response_model=PhageProject)
async def get_project(
    project_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Get project details."""
    try:
        cursor = await db.execute(
            "SELECT * FROM phage_projects WHERE id = ?",
            (project_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Project not found")

        return dict(row)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting project: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Delete a project and all associated data."""
    try:
        # Check if project exists
        cursor = await db.execute(
            "SELECT id FROM phage_projects WHERE id = ?",
            (project_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Project not found")

        # Delete project (cascade will handle related records)
        await db.execute(
            "DELETE FROM phage_projects WHERE id = ?",
            (project_id,)
        )
        await db.commit()

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting project: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# Generation
# ============================================================================

@router.post("/projects/{project_id}/generate", status_code=status.HTTP_202_ACCEPTED)
async def submit_generation_job(
    project_id: int,
    job_request: GenerationJobCreate,
    db: aiosqlite.Connection = Depends(get_db)
):
    """
    Submit a phage genome generation job using Celery.

    Returns 202 Accepted with job_id and celery_task_id.
    Poll /api/phage/generation/{job_id} for status.
    """
    try:
        # Check if project exists
        cursor = await db.execute(
            "SELECT id, user_id FROM phage_projects WHERE id = ?",
            (project_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Project not found")

        user_id = row['user_id']

        # Create generation job
        cursor = await db.execute(
            """
            INSERT INTO phage_generation_jobs (
                project_id, user_id, status, prompt_sequence, prompt_length,
                temperature, num_sequences, apply_quality_filter,
                apply_tropism_filter, apply_diversity_filter
            ) VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                project_id,
                user_id,
                job_request.prompt_sequence,
                len(job_request.prompt_sequence),
                job_request.temperature,
                job_request.num_sequences,
                job_request.constraints.apply_quality_filter,
                job_request.constraints.apply_tropism_filter,
                job_request.constraints.apply_diversity_filter
            )
        )
        await db.commit()

        job_id = cursor.lastrowid

        # Submit Celery task
        job_config = {
            'num_sequences': job_request.num_sequences,
            'temperature': job_request.temperature,
            'prompt_sequence': job_request.prompt_sequence,
            'apply_quality_filter': job_request.constraints.apply_quality_filter,
            'apply_tropism_filter': job_request.constraints.apply_tropism_filter,
            'apply_diversity_filter': job_request.constraints.apply_diversity_filter
        }

        task = run_generation_celery.apply_async(
            args=[job_id, project_id, job_config],
            queue='generation'
        )

        logger.info(f"Submitted Celery task {task.id} for job {job_id}")

        return {
            "job_id": job_id,
            "celery_task_id": task.id,
            "status": "pending",
            "message": "Generation job submitted to Celery queue"
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error submitting generation job: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/generation/{job_id}", response_model=GenerationJob)
async def get_generation_job_status(
    job_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Get generation job status."""
    try:
        cursor = await db.execute(
            "SELECT * FROM phage_generation_jobs WHERE id = ?",
            (job_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Job not found")

        return dict(row)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting job status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/generation/{job_id}/sequences", response_model=List[PhageSequenceSummary])
async def list_job_sequences(
    job_id: int,
    filter_passed: Optional[bool] = None,
    db: aiosqlite.Connection = Depends(get_db)
):
    """List sequences from a generation job."""
    try:
        # Build query
        query = "SELECT * FROM phage_sequences WHERE generation_job_id = ?"
        params = [job_id]

        if filter_passed is not None:
            if filter_passed:
                query += " AND passed_quality_filter = 1 AND passed_tropism_filter = 1"
            else:
                query += " AND (passed_quality_filter = 0 OR passed_tropism_filter = 0)"

        query += " ORDER BY created_at DESC"

        cursor = await db.execute(query, params)
        rows = await cursor.fetchall()

        return [dict(row) for row in rows]

    except Exception as e:
        logger.error(f"Error listing sequences: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# Sequences
# ============================================================================

@router.get("/sequences/{sequence_id}", response_model=PhageSequence)
async def get_sequence(
    sequence_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Get detailed sequence information."""
    try:
        cursor = await db.execute(
            "SELECT * FROM phage_sequences WHERE id = ?",
            (sequence_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Sequence not found")

        return dict(row)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting sequence: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# Export
# ============================================================================

@router.get("/sequences/{sequence_id}/export/fasta")
async def export_sequence_fasta(
    sequence_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Export sequence in FASTA format."""
    try:
        cursor = await db.execute(
            "SELECT * FROM phage_sequences WHERE id = ?",
            (sequence_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Sequence not found")

        seq_dict = dict(row)

        # Build FASTA
        fasta_content = f">{seq_dict['sequence_identifier']} length={seq_dict['length']} GC={seq_dict['gc_content']:.1f}%\n"

        # Split sequence into lines of 80 characters
        sequence = seq_dict['sequence']
        for i in range(0, len(sequence), 80):
            fasta_content += sequence[i:i+80] + "\n"

        return StreamingResponse(
            iter([fasta_content]),
            media_type="text/plain",
            headers={
                "Content-Disposition": f"attachment; filename={seq_dict['sequence_identifier']}.fasta"
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting FASTA: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sequences/{sequence_id}/export/genbank")
async def export_sequence_genbank(
    sequence_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Export sequence in GenBank format with annotations."""
    try:
        # Get sequence
        cursor = await db.execute(
            "SELECT * FROM phage_sequences WHERE id = ?",
            (sequence_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Sequence not found")

        seq_dict = dict(row)

        # Get annotations
        cursor = await db.execute(
            "SELECT * FROM phage_gene_annotations WHERE sequence_id = ? ORDER BY start_position",
            (sequence_id,)
        )
        annotation_rows = await cursor.fetchall()
        annotations = [dict(r) for r in annotation_rows]

        # Export to GenBank
        exporter = GenBankExporter()
        genbank_content = exporter.export_sequence(
            sequence_data=seq_dict,
            annotations=annotations,
            organism="Synthetic bacteriophage",
            description=f"Evo2-generated phage genome {seq_dict['sequence_identifier']}"
        )

        return StreamingResponse(
            iter([genbank_content]),
            media_type="text/plain",
            headers={
                "Content-Disposition": f"attachment; filename={seq_dict['sequence_identifier']}.gb"
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting GenBank: {e}")
        raise HTTPException(status_code=500, detail=str(e))
