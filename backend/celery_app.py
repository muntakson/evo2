"""
Celery Application Configuration

Provides distributed task queue for long-running phage generation and annotation jobs.
"""
import os
from celery import Celery
from celery.signals import worker_ready, worker_shutdown
from config import get_settings

settings = get_settings()

# Initialize Celery app
celery_app = Celery(
    'evo2_phage',
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=[
        'workers.generation_worker',
        'workers.annotation_worker'
    ]
)

# Celery configuration
celery_app.conf.update(
    # Task settings
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,

    # Result backend settings
    result_expires=3600 * 24,  # 24 hours
    result_backend_transport_options={
        'master_name': 'mymaster',
    },

    # Worker settings
    worker_prefetch_multiplier=1,  # One task at a time per worker
    worker_max_tasks_per_child=10,  # Restart worker after 10 tasks (memory cleanup)

    # Task routing
    task_routes={
        'workers.generation_worker.*': {'queue': 'generation'},
        'workers.annotation_worker.*': {'queue': 'annotation'},
    },

    # Task time limits
    task_soft_time_limit=3600,  # 1 hour soft limit
    task_time_limit=7200,       # 2 hour hard limit

    # Task result settings
    task_track_started=True,
    task_send_sent_event=True,

    # Retry settings
    task_acks_late=True,
    task_reject_on_worker_lost=True,
)


@worker_ready.connect
def on_worker_ready(sender=None, **kwargs):
    """Initialize EVO2 model when worker starts."""
    from models.evo2_model import evo2_model
    import logging

    logger = logging.getLogger(__name__)
    logger.info("Celery worker starting, initializing EVO2 model...")

    try:
        evo2_model.initialize(
            model_name=settings.evo2_model_name,
            device=settings.evo2_device
        )
        if evo2_model.is_mock:
            logger.warning("Worker running in MOCK mode")
        else:
            logger.info("EVO2 model loaded successfully in worker")
    except Exception as e:
        logger.error(f"Failed to load EVO2 model in worker: {e}")


@worker_shutdown.connect
def on_worker_shutdown(sender=None, **kwargs):
    """Cleanup on worker shutdown."""
    import logging
    logger = logging.getLogger(__name__)
    logger.info("Celery worker shutting down...")


if __name__ == '__main__':
    celery_app.start()
