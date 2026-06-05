"""
Configuration settings for EVO2 Portal
"""
import os
from pathlib import Path
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Application
    app_name: str = "EVO2 Variant Effect Prediction Portal"
    debug: bool = False

    # Paths
    base_dir: Path = Path(__file__).parent
    database_path: Path = Path(__file__).parent / "evo2_portal.db"
    log_dir: Path = Path(__file__).parent / "logs"

    # Server
    host: str = "0.0.0.0"
    port: int = 5536

    # Security
    secret_key: str = "change-this-in-production-use-openssl-rand-hex-32"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    # CORS (parsed from comma-separated string in .env)
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse CORS origins from comma-separated string."""
        return [origin.strip() for origin in self.cors_origins.split(',') if origin.strip()]

    # EVO2 Model
    evo2_model_name: str = "evo2_7b"
    evo2_device: str = "cuda:0"
    prediction_window_size: int = 8192

    # Pathogenicity thresholds (from BRCA1 analysis)
    pathogenicity_threshold: float = -0.0009178519
    lof_std: float = 0.0015140239  # Loss of function std dev
    func_std: float = 0.0009016589  # Functional std dev

    # Redis (for job queue)
    redis_url: str = "redis://localhost:6379/0"

    # NCBI API
    ncbi_api_key: str | None = None
    ncbi_email: str = "evo2portal@example.com"

    # Rate limits
    ucsc_request_timeout: int = 30
    clinvar_min_request_interval: float = 0.34  # 3 req/sec without API key

    # Logging
    log_level: str = "INFO"

    # Legacy Flask key (mapped to secret_key)
    flask_secret_key: str | None = None

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"  # Ignore extra fields from .env


@lru_cache
def get_settings() -> Settings:
    return Settings()


# Chromosome sizes for hg38
CHROMOSOME_SIZES = {
    'chr1': 248956422, 'chr2': 242193529, 'chr3': 198295559,
    'chr4': 190214555, 'chr5': 181538259, 'chr6': 170805979,
    'chr7': 159345973, 'chr8': 145138636, 'chr9': 138394717,
    'chr10': 133797422, 'chr11': 135086622, 'chr12': 133275309,
    'chr13': 114364328, 'chr14': 107043718, 'chr15': 101991189,
    'chr16': 90338345, 'chr17': 83257441, 'chr18': 80373285,
    'chr19': 58617616, 'chr20': 64444167, 'chr21': 46709983,
    'chr22': 50818468, 'chrX': 156040895, 'chrY': 57227415,
    'chrM': 16569
}

# Valid nucleotides
VALID_BASES = {'A', 'C', 'G', 'T'}
