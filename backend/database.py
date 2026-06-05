"""
Database connection and initialization for EVO2 Portal.
"""
import aiosqlite
import logging
from pathlib import Path
from contextlib import asynccontextmanager

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Global database connection pool (for FastAPI lifespan)
_db_connection = None


async def init_database():
    """Initialize the database with schema."""
    db_path = settings.database_path
    schema_path = Path(__file__).parent / "schema.sql"
    phage_schema_path = Path(__file__).parent / "schema_phage.sql"

    logger.info(f"Initializing database at {db_path}")

    async with aiosqlite.connect(db_path) as db:
        # Read and execute main schema
        if schema_path.exists():
            with open(schema_path, 'r') as f:
                schema_sql = f.read()
            await db.executescript(schema_sql)
            await db.commit()
            logger.info("Database schema initialized")
        else:
            logger.warning(f"Schema file not found: {schema_path}")

        # Read and execute phage schema extension
        if phage_schema_path.exists():
            with open(phage_schema_path, 'r') as f:
                phage_schema_sql = f.read()
            await db.executescript(phage_schema_sql)
            await db.commit()
            logger.info("Phage schema extension initialized")
        else:
            logger.info("Phage schema extension not found (optional)")


async def get_db():
    """
    Dependency to get database connection.

    Yields an aiosqlite connection for each request.
    """
    async with aiosqlite.connect(settings.database_path) as db:
        db.row_factory = aiosqlite.Row
        yield db


@asynccontextmanager
async def get_db_context():
    """
    Context manager for database operations outside of FastAPI requests.
    """
    async with aiosqlite.connect(settings.database_path) as db:
        db.row_factory = aiosqlite.Row
        yield db


async def check_database_health() -> dict:
    """Check database connection health."""
    try:
        async with aiosqlite.connect(settings.database_path) as db:
            cursor = await db.execute("SELECT COUNT(*) FROM users")
            user_count = (await cursor.fetchone())[0]

            cursor = await db.execute("SELECT COUNT(*) FROM variants")
            variant_count = (await cursor.fetchone())[0]

            cursor = await db.execute("SELECT COUNT(*) FROM predictions")
            prediction_count = (await cursor.fetchone())[0]

            cursor = await db.execute(
                "SELECT COUNT(*) FROM prediction_jobs WHERE status = 'pending'"
            )
            pending_jobs = (await cursor.fetchone())[0]

            return {
                "status": "healthy",
                "users": user_count,
                "variants": variant_count,
                "predictions": prediction_count,
                "pending_jobs": pending_jobs
            }
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        return {
            "status": "unhealthy",
            "error": str(e)
        }
