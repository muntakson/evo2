"""
Phage Generation Worker

Celery tasks for background phage genome generation and filtering.
"""
import logging
from datetime import datetime
from typing import Dict, Any

from celery import Task
from celery_app import celery_app
from database import get_db_context
from services.generation import PhageGenerator
from services.filtering import FilterPipeline
from services.metrics import SequenceScorer
from models.evo2_model import evo2_model
from models.phage_schemas import GenerationJobCreate

logger = logging.getLogger(__name__)


class GenerationTask(Task):
    """
    Custom task class with progress tracking.

    Allows updating job status in database during execution.
    """

    def update_job_status(self, job_id: int, status: str, **kwargs):
        """Update job status in database."""
        import asyncio

        async def _update():
            async with get_db_context() as db:
                update_fields = ["status = ?"]
                values = [status]

                for key, value in kwargs.items():
                    update_fields.append(f"{key} = ?")
                    values.append(value)

                values.append(job_id)

                await db.execute(
                    f"""
                    UPDATE phage_generation_jobs
                    SET {', '.join(update_fields)}
                    WHERE id = ?
                    """,
                    tuple(values)
                )
                await db.commit()

        asyncio.run(_update())

    def update_progress(self, job_id: int, current: int, total: int, message: str = ""):
        """Update task progress."""
        self.update_state(
            state='PROGRESS',
            meta={
                'current': current,
                'total': total,
                'message': message,
                'percent': int((current / total) * 100) if total > 0 else 0
            }
        )
        logger.info(f"Job {job_id}: {message} ({current}/{total})")


@celery_app.task(
    bind=True,
    base=GenerationTask,
    name='workers.generation_worker.run_generation',
    max_retries=3,
    default_retry_delay=60
)
def run_generation(
    self,
    job_id: int,
    project_id: int,
    job_config: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Run phage genome generation task.

    Args:
        job_id: Generation job ID
        project_id: Project ID
        job_config: Generation configuration (temperature, num_sequences, etc.)

    Returns:
        Dictionary with generation results and statistics
    """
    import asyncio

    logger.info(f"Starting generation job {job_id} for project {project_id}")

    try:
        # Update status to running
        self.update_job_status(
            job_id,
            'running',
            started_at=datetime.now()
        )

        # Initialize services
        generator = PhageGenerator(evo2_model)
        filter_pipeline = FilterPipeline()
        scorer = SequenceScorer(evo2_model)

        # Extract configuration
        num_sequences = job_config.get('num_sequences', 100)
        temperature = job_config.get('temperature', 0.8)
        prompt_sequence = job_config.get('prompt_sequence', '')
        apply_quality = job_config.get('apply_quality_filter', True)
        apply_tropism = job_config.get('apply_tropism_filter', True)
        apply_diversity = job_config.get('apply_diversity_filter', True)

        # Phase 1: Generation
        self.update_progress(
            job_id,
            current=0,
            total=num_sequences,
            message="Generating sequences..."
        )

        def progress_callback(current, total):
            self.update_progress(job_id, current, total, f"Generated {current}/{total} sequences")

        generated_sequences = generator.generate_candidates(
            num_sequences=num_sequences,
            prompt_length=len(prompt_sequence),
            temperature=temperature,
            target_length=5386,  # ΦX174 length
            batch_size=10,
            callback=progress_callback
        )

        # Update database with generated count
        self.update_job_status(
            job_id,
            'running',
            sequences_generated=len(generated_sequences)
        )

        logger.info(f"Job {job_id}: Generated {len(generated_sequences)} sequences")

        # Phase 2: Filtering
        self.update_job_status(job_id, 'filtering')
        self.update_progress(
            job_id,
            current=0,
            total=len(generated_sequences),
            message="Filtering sequences..."
        )

        sequences_to_filter = [
            (seq.identifier, seq.sequence)
            for seq in generated_sequences
        ]

        filter_results = filter_pipeline.filter_batch(
            sequences=sequences_to_filter,
            apply_quality=apply_quality,
            apply_tropism=apply_tropism,
            apply_diversity=apply_diversity
        )

        # Phase 3: Store results
        async def store_results():
            async with get_db_context() as db:
                for gen_seq, filter_result in zip(generated_sequences, filter_results):
                    # Calculate additional metrics (skip expensive Evo2 scoring)
                    metrics = scorer.calculate_all_metrics(
                        gen_seq.sequence,
                        calculate_evo_score=False
                    )

                    await db.execute(
                        """
                        INSERT INTO phage_sequences (
                            generation_job_id, project_id, sequence_identifier,
                            sequence, length, gc_content,
                            passed_quality_filter, has_homopolymers, max_homopolymer_length,
                            passed_tropism_filter, spike_protein_identity,
                            passed_diversity_filter, avg_amino_acid_identity,
                            num_predicted_genes, genetic_architecture_score, shannon_diversity,
                            evo2_score, evo2_perplexity
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            job_id,
                            project_id,
                            gen_seq.identifier,
                            gen_seq.sequence,
                            gen_seq.length,
                            gen_seq.gc_content,
                            filter_result.passed_quality,
                            filter_result.quality_metrics.get('has_homopolymers', False),
                            filter_result.quality_metrics.get('max_homopolymer_length'),
                            filter_result.passed_tropism,
                            filter_result.tropism_metrics.get('spike_identity'),
                            filter_result.passed_diversity,
                            filter_result.diversity_metrics.get('avg_amino_acid_identity'),
                            filter_result.quality_metrics.get('num_predicted_genes'),
                            filter_result.diversity_metrics.get('architecture_score'),
                            filter_result.diversity_metrics.get('shannon_diversity'),
                            metrics.get('evo2_score'),
                            metrics.get('evo2_perplexity')
                        )
                    )

                await db.commit()

        asyncio.run(store_results())

        # Get statistics
        stats = filter_pipeline.get_stats()

        # Update job with completion
        self.update_job_status(
            job_id,
            'completed',
            completed_at=datetime.now(),
            sequences_passed_quality=stats['passed_quality'],
            sequences_passed_tropism=stats['passed_tropism'],
            sequences_passed_diversity=stats['passed_diversity']
        )

        logger.info(f"Job {job_id} completed successfully")

        return {
            'job_id': job_id,
            'status': 'completed',
            'sequences_generated': len(generated_sequences),
            'statistics': stats
        }

    except Exception as e:
        logger.error(f"Error in generation job {job_id}: {e}", exc_info=True)

        # Update job with error
        self.update_job_status(
            job_id,
            'failed',
            completed_at=datetime.now(),
            error_message=str(e)
        )

        # Retry on recoverable errors
        if isinstance(e, (ConnectionError, TimeoutError)):
            raise self.retry(exc=e, countdown=60)

        raise


@celery_app.task(
    name='workers.generation_worker.cancel_generation',
    max_retries=1
)
def cancel_generation(job_id: int) -> Dict[str, str]:
    """
    Cancel a running generation job.

    Args:
        job_id: Job ID to cancel

    Returns:
        Status dictionary
    """
    import asyncio

    async def _cancel():
        async with get_db_context() as db:
            await db.execute(
                """
                UPDATE phage_generation_jobs
                SET status = 'cancelled', completed_at = ?
                WHERE id = ? AND status IN ('pending', 'running', 'filtering')
                """,
                (datetime.now(), job_id)
            )
            await db.commit()

    asyncio.run(_cancel())

    logger.info(f"Cancelled generation job {job_id}")

    return {
        'job_id': job_id,
        'status': 'cancelled'
    }
