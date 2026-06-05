"""
Phage Gene Annotation Endpoints

API endpoints for gene prediction and annotation.
"""
import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
import aiosqlite

from database import get_db
from workers.annotation_worker import annotate_sequence as annotate_sequence_celery

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/phage",
    tags=["phage-annotations"]
)


@router.post("/sequences/{sequence_id}/annotate", status_code=status.HTTP_202_ACCEPTED)
async def annotate_sequence(
    sequence_id: int,
    force_recompute: bool = False,
    db: aiosqlite.Connection = Depends(get_db)
):
    """
    Run gene prediction and annotation on a sequence using Celery.

    Returns 202 Accepted with celery_task_id and processes in background.
    """
    try:
        # Check if sequence exists
        cursor = await db.execute(
            "SELECT id, sequence FROM phage_sequences WHERE id = ?",
            (sequence_id,)
        )
        row = await cursor.fetchone()

        if not row:
            raise HTTPException(status_code=404, detail="Sequence not found")

        # Check if already annotated
        cursor = await db.execute(
            "SELECT COUNT(*) FROM phage_gene_annotations WHERE sequence_id = ?",
            (sequence_id,)
        )
        count = (await cursor.fetchone())[0]

        if count > 0 and not force_recompute:
            return {
                "message": "Sequence already annotated",
                "sequence_id": sequence_id,
                "num_genes": count
            }

        # Submit Celery task
        task = annotate_sequence_celery.apply_async(
            args=[sequence_id, force_recompute],
            queue='annotation'
        )

        logger.info(f"Submitted annotation Celery task {task.id} for sequence {sequence_id}")

        return {
            "message": "Annotation submitted to Celery queue",
            "sequence_id": sequence_id,
            "celery_task_id": task.id
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error submitting annotation: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sequences/{sequence_id}/annotations")
async def get_sequence_annotations(
    sequence_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Get gene annotations for a sequence."""
    try:
        cursor = await db.execute(
            """
            SELECT * FROM phage_gene_annotations
            WHERE sequence_id = ?
            ORDER BY start_position
            """,
            (sequence_id,)
        )
        rows = await cursor.fetchall()

        annotations = [dict(row) for row in rows]

        return {
            "sequence_id": sequence_id,
            "num_genes": len(annotations),
            "annotations": annotations
        }

    except Exception as e:
        logger.error(f"Error getting annotations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sequences/{sequence_id}/summary")
async def get_sequence_summary(
    sequence_id: int,
    db: aiosqlite.Connection = Depends(get_db)
):
    """
    Get comprehensive sequence summary including annotations.
    """
    try:
        # Get sequence details
        cursor = await db.execute(
            "SELECT * FROM phage_sequences WHERE id = ?",
            (sequence_id,)
        )
        seq_row = await cursor.fetchone()

        if not seq_row:
            raise HTTPException(status_code=404, detail="Sequence not found")

        sequence = dict(seq_row)

        # Get annotations
        cursor = await db.execute(
            """
            SELECT * FROM phage_gene_annotations
            WHERE sequence_id = ?
            ORDER BY start_position
            """,
            (sequence_id,)
        )
        annotation_rows = await cursor.fetchall()

        annotations = [dict(row) for row in annotation_rows]

        # Compute summary statistics
        overlapping_genes = sum(1 for a in annotations if a['is_overlapping'])
        annotated_genes = sum(1 for a in annotations if a['predicted_function'])

        return {
            "sequence": sequence,
            "annotations": annotations,
            "summary": {
                "total_genes": len(annotations),
                "overlapping_genes": overlapping_genes,
                "annotated_genes": annotated_genes,
                "annotation_rate": (annotated_genes / len(annotations) * 100) if annotations else 0
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting sequence summary: {e}")
        raise HTTPException(status_code=500, detail=str(e))
