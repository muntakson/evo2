"""
EVO2 Variant Effect Prediction Portal - FastAPI Backend

Main application entry point.
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from database import init_database, check_database_health
from models.evo2_model import evo2_model
from routers import (
    auth_router,
    variants_router,
    predictions_router,
    genes_router,
    phage_router,
    phage_annotations_router,
    tutorials_router,
    generation_router,
    projects_router,
    sequences_router,
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.

    Handles startup and shutdown events.
    """
    # Startup
    logger.info("Starting EVO2 Portal...")

    # Initialize database
    await init_database()
    logger.info("Database initialized")

    # Initialize EVO2 model
    logger.info("Loading EVO2 model (this may take a few minutes)...")
    try:
        evo2_model.initialize(
            model_name=settings.evo2_model_name,
            device=settings.evo2_device
        )
        if evo2_model.is_mock:
            logger.warning("Running in MOCK mode - predictions will be simulated")
        else:
            logger.info("EVO2 model loaded successfully")
    except Exception as e:
        logger.error(f"Failed to load EVO2 model: {e}")
        logger.warning("Application will run in degraded mode")

    # Seed common genes
    from database import get_db_context
    from routers.genes import COMMON_GENES
    async with get_db_context() as db:
        for gene in COMMON_GENES:
            await db.execute(
                """
                INSERT OR IGNORE INTO genes (
                    symbol, name, chromosome, start_position, end_position, strand
                ) VALUES (?, ?, ?, ?, ?, ?)
                """,
                (gene.symbol, gene.name, gene.chromosome, gene.start_position, gene.end_position, gene.strand)
            )
        await db.commit()
        logger.info(f"Seeded {len(COMMON_GENES)} common genes")

    logger.info(f"EVO2 Portal ready at http://{settings.host}:{settings.port}")

    yield

    # Shutdown
    logger.info("Shutting down EVO2 Portal...")

    # Close service connections
    from services.ucsc_service import get_ucsc_service
    from services.clinvar_service import get_clinvar_service
    try:
        await get_ucsc_service().close()
        await get_clinvar_service().close()
    except Exception:
        pass

    logger.info("Shutdown complete")


# Create FastAPI application
app = FastAPI(
    title=settings.app_name,
    description="""
    EVO2 Variant Effect Prediction Portal

    Predict the pathogenicity of single nucleotide variants using the EVO2 7B model.

    Features:
    - Submit variants by genomic coordinates
    - Get EVO2 pathogenicity predictions with confidence scores
    - Compare predictions with ClinVar classifications
    - Browse genes and known variants
    """,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(variants_router)
app.include_router(predictions_router)
app.include_router(genes_router)
app.include_router(phage_router)
app.include_router(phage_annotations_router)
app.include_router(tutorials_router)
app.include_router(generation_router)
app.include_router(projects_router)
app.include_router(sequences_router)


@app.get("/health")
async def health_check():
    """
    Health check endpoint.

    Returns system status including model and database health.
    """
    # Check database
    db_health = await check_database_health()

    # Check model
    model_status = {
        "ready": evo2_model.is_ready,
        "mock_mode": evo2_model.is_mock,
        "memory": evo2_model.get_memory_usage()
    }

    # Overall status
    healthy = db_health.get("status") == "healthy" and evo2_model.is_ready

    return {
        "status": "healthy" if healthy else "degraded",
        "database": db_health,
        "model": model_status,
        "version": "1.0.0"
    }


@app.get("/")
async def root():
    """Root endpoint - redirects to API docs."""
    return {
        "message": "EVO2 Variant Effect Prediction Portal",
        "docs": "/api/docs",
        "health": "/health"
    }


@app.get("/api/status")
async def api_status():
    """Detailed API status."""
    return {
        "app_name": settings.app_name,
        "model": {
            "name": settings.evo2_model_name,
            "ready": evo2_model.is_ready,
            "mock_mode": evo2_model.is_mock,
            "device": settings.evo2_device
        },
        "config": {
            "window_size": settings.prediction_window_size,
            "pathogenicity_threshold": settings.pathogenicity_threshold
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug
    )
