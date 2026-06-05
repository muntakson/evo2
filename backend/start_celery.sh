#!/bin/bash
# Start Celery worker for phage generation

source venv/bin/activate
celery -A celery_app worker --loglevel=info --queue=generation --concurrency=1
