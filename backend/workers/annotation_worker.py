"""
Gene Annotation Worker

Celery tasks for background gene prediction and annotation.
"""
import logging
from datetime import datetime
from typing import Dict, Any, List

from celery import Task
from celery_app import celery_app
from database import get_db_context
from services.filtering.orf_predictor import PhageORFPredictor
from services.external.blast_service import BlastService

logger = logging.getLogger(__name__)


class AnnotationTask(Task):
    """Custom task class for annotation with progress tracking."""

    def update_progress(self, sequence_id: int, current: int, total: int, message: str = ""):
        """Update task progress."""
        self.update_state(
            state='PROGRESS',
            meta={
                'sequence_id': sequence_id,
                'current': current,
                'total': total,
                'message': message,
                'percent': int((current / total) * 100) if total > 0 else 0
            }
        )
        logger.info(f"Sequence {sequence_id}: {message} ({current}/{total})")


@celery_app.task(
    bind=True,
    base=AnnotationTask,
    name='workers.annotation_worker.annotate_sequence',
    max_retries=3,
    default_retry_delay=30
)
def annotate_sequence(
    self,
    sequence_id: int,
    force_recompute: bool = False
) -> Dict[str, Any]:
    """
    Run gene prediction and annotation on a sequence.

    Args:
        sequence_id: Sequence ID to annotate
        force_recompute: If True, recompute even if annotations exist

    Returns:
        Dictionary with annotation results
    """
    import asyncio

    logger.info(f"Starting annotation for sequence {sequence_id}")

    try:
        # Get sequence from database
        async def get_sequence():
            async with get_db_context() as db:
                cursor = await db.execute(
                    "SELECT * FROM phage_sequences WHERE id = ?",
                    (sequence_id,)
                )
                row = await cursor.fetchone()
                if not row:
                    raise ValueError(f"Sequence {sequence_id} not found")
                return dict(row)

        sequence_data = asyncio.run(get_sequence())

        # Check if annotations already exist
        if not force_recompute:
            async def check_annotations():
                async with get_db_context() as db:
                    cursor = await db.execute(
                        "SELECT COUNT(*) as count FROM phage_gene_annotations WHERE sequence_id = ?",
                        (sequence_id,)
                    )
                    row = await cursor.fetchone()
                    return row['count']

            existing_count = asyncio.run(check_annotations())
            if existing_count > 0:
                logger.info(f"Sequence {sequence_id} already has {existing_count} annotations, skipping")
                return {
                    'sequence_id': sequence_id,
                    'status': 'skipped',
                    'annotations_count': existing_count,
                    'message': 'Annotations already exist'
                }

        # Initialize services
        orf_predictor = PhageORFPredictor()
        blast_service = BlastService()

        # Phase 1: Predict ORFs
        self.update_progress(sequence_id, 1, 3, "Predicting ORFs...")

        orfs = orf_predictor.predict_orfs(
            sequence_data['sequence'],
            min_length=100,
            use_blast=blast_service.is_available
        )

        logger.info(f"Sequence {sequence_id}: Found {len(orfs)} ORFs")

        # Phase 2: Annotate with BLAST (if available)
        if blast_service.is_available:
            self.update_progress(sequence_id, 2, 3, f"Annotating {len(orfs)} genes with BLAST...")

            for i, orf in enumerate(orfs):
                if orf.get('protein_sequence'):
                    try:
                        annotation = blast_service.annotate_protein(orf['protein_sequence'])
                        if annotation:
                            orf['predicted_function'] = annotation.get('function', 'Hypothetical protein')
                            orf['blast_identity'] = annotation.get('identity')
                            orf['blast_evalue'] = annotation.get('evalue')
                            orf['blast_hit_id'] = annotation.get('best_match')
                    except Exception as e:
                        logger.warning(f"BLAST annotation failed for ORF {i}: {e}")
                        orf['predicted_function'] = 'Hypothetical protein'
        else:
            logger.info("BLAST not available, skipping functional annotation")
            for orf in orfs:
                orf['predicted_function'] = 'Hypothetical protein'

        # Phase 3: Store annotations
        self.update_progress(sequence_id, 3, 3, "Storing annotations...")

        async def store_annotations():
            async with get_db_context() as db:
                # Delete existing annotations if force recompute
                if force_recompute:
                    await db.execute(
                        "DELETE FROM phage_gene_annotations WHERE sequence_id = ?",
                        (sequence_id,)
                    )

                # Insert new annotations
                for orf in orfs:
                    await db.execute(
                        """
                        INSERT INTO phage_gene_annotations (
                            sequence_id, gene_name, gene_number,
                            start_position, end_position, strand, length,
                            protein_sequence, predicted_function,
                            blast_hit_id, blast_identity, blast_evalue,
                            is_overlapping
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            sequence_id,
                            orf.get('gene_name'),
                            orf.get('gene_number'),
                            orf['start'],
                            orf['end'],
                            orf['strand'],
                            orf['length'],
                            orf.get('protein_sequence'),
                            orf.get('predicted_function', 'Hypothetical protein'),
                            orf.get('blast_hit_id'),
                            orf.get('blast_identity'),
                            orf.get('blast_evalue'),
                            orf.get('is_overlapping', False)
                        )
                    )

                # Update sequence with gene count
                await db.execute(
                    """
                    UPDATE phage_sequences
                    SET num_predicted_genes = ?
                    WHERE id = ?
                    """,
                    (len(orfs), sequence_id)
                )

                await db.commit()

        asyncio.run(store_annotations())

        logger.info(f"Annotation completed for sequence {sequence_id}: {len(orfs)} genes")

        return {
            'sequence_id': sequence_id,
            'status': 'completed',
            'annotations_count': len(orfs),
            'orfs': orfs
        }

    except Exception as e:
        logger.error(f"Error annotating sequence {sequence_id}: {e}", exc_info=True)

        # Retry on recoverable errors
        if isinstance(e, (ConnectionError, TimeoutError)):
            raise self.retry(exc=e, countdown=30)

        raise


@celery_app.task(
    name='workers.annotation_worker.batch_annotate',
    max_retries=1
)
def batch_annotate(
    sequence_ids: List[int],
    force_recompute: bool = False
) -> Dict[str, Any]:
    """
    Annotate multiple sequences in batch.

    Args:
        sequence_ids: List of sequence IDs
        force_recompute: If True, recompute existing annotations

    Returns:
        Summary of batch annotation
    """
    from celery import group

    logger.info(f"Starting batch annotation for {len(sequence_ids)} sequences")

    # Create group of annotation tasks
    job = group(
        annotate_sequence.s(seq_id, force_recompute)
        for seq_id in sequence_ids
    )

    # Execute group
    result = job.apply_async()

    # Wait for completion (with timeout)
    results = result.get(timeout=3600)  # 1 hour timeout

    # Summarize results
    completed = sum(1 for r in results if r.get('status') == 'completed')
    skipped = sum(1 for r in results if r.get('status') == 'skipped')
    failed = len(results) - completed - skipped

    return {
        'total': len(sequence_ids),
        'completed': completed,
        'skipped': skipped,
        'failed': failed,
        'results': results
    }
