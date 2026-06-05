"""
UCSC Genome Browser API Integration

Fetches reference sequences for hg38 assembly.
API Documentation: https://api.genome.ucsc.edu/
"""
import logging
from typing import Optional

import httpx

from config import get_settings, CHROMOSOME_SIZES

logger = logging.getLogger(__name__)
settings = get_settings()

UCSC_API_BASE = "https://api.genome.ucsc.edu"


class UCSCService:
    """Service for interacting with UCSC Genome Browser API."""

    def __init__(self, timeout: int = None):
        self.timeout = timeout or settings.ucsc_request_timeout
        self.client = httpx.AsyncClient(timeout=self.timeout)

    async def close(self):
        """Close the HTTP client."""
        await self.client.aclose()

    def normalize_chromosome(self, chromosome: str) -> str:
        """Ensure chromosome has 'chr' prefix."""
        if not chromosome.startswith('chr'):
            return f'chr{chromosome}'
        return chromosome

    async def fetch_sequence(
        self,
        chromosome: str,
        start: int,
        end: int,
        assembly: str = "hg38"
    ) -> Optional[str]:
        """
        Fetch DNA sequence from UCSC Genome Browser API.

        Args:
            chromosome: Chromosome name (e.g., 'chr17' or '17')
            start: Start position (0-based, inclusive)
            end: End position (0-based, exclusive)
            assembly: Genome assembly (default: hg38)

        Returns:
            DNA sequence string (uppercase) or None on error
        """
        chrom = self.normalize_chromosome(chromosome)

        # Validate chromosome
        if chrom not in CHROMOSOME_SIZES:
            logger.error(f"Invalid chromosome: {chrom}")
            return None

        # Validate coordinates
        if start < 0 or end <= start or end > CHROMOSOME_SIZES[chrom]:
            logger.error(f"Invalid coordinates: {chrom}:{start}-{end}")
            return None

        # UCSC API uses semicolons for parameter separation
        url = f"{UCSC_API_BASE}/getData/sequence"
        params = f"genome={assembly};chrom={chrom};start={start};end={end}"

        try:
            logger.info(f"Fetching sequence: {chrom}:{start}-{end} ({end - start} bp)")
            response = await self.client.get(f"{url}?{params}")
            response.raise_for_status()

            data = response.json()
            sequence = data.get('dna', '').upper()

            if not sequence:
                logger.error(f"Empty sequence returned for {chrom}:{start}-{end}")
                return None

            logger.info(f"Retrieved {len(sequence)} bp sequence")
            return sequence

        except httpx.HTTPError as e:
            logger.error(f"UCSC API HTTP error: {e}")
            return None
        except Exception as e:
            logger.error(f"UCSC API error: {e}")
            return None

    async def fetch_sequence_around_position(
        self,
        chromosome: str,
        position: int,
        window_size: int = 8192,
        assembly: str = "hg38"
    ) -> Optional[tuple[str, int, int]]:
        """
        Fetch sequence window centered around a position.

        Args:
            chromosome: Chromosome name
            position: 1-based genomic position to center on
            window_size: Total window size in bp
            assembly: Genome assembly

        Returns:
            Tuple of (sequence, start, end) or None on error
        """
        chrom = self.normalize_chromosome(chromosome)
        half_window = window_size // 2

        # Convert 1-based position to 0-based for API
        pos_0based = position - 1

        # Calculate window (0-based coordinates)
        start = max(0, pos_0based - half_window)
        end = min(CHROMOSOME_SIZES.get(chrom, 0), pos_0based + half_window)

        sequence = await self.fetch_sequence(chrom, start, end, assembly)

        if sequence:
            return (sequence, start, end)
        return None

    async def verify_reference_allele(
        self,
        chromosome: str,
        position: int,
        ref_allele: str,
        assembly: str = "hg38"
    ) -> tuple[bool, Optional[str]]:
        """
        Verify that the reference allele matches the genome.

        Args:
            chromosome: Chromosome name
            position: 1-based genomic position
            ref_allele: Expected reference allele
            assembly: Genome assembly

        Returns:
            Tuple of (matches, actual_allele)
        """
        # Convert to 0-based for API
        start = position - 1
        end = start + len(ref_allele)

        actual = await self.fetch_sequence(chromosome, start, end, assembly)

        if actual is None:
            return (False, None)

        matches = actual.upper() == ref_allele.upper()
        return (matches, actual)

    def get_chromosome_info(self, assembly: str = "hg38") -> dict:
        """Get chromosome sizes and info."""
        return CHROMOSOME_SIZES.copy()

    def get_chromosomes(self) -> list[str]:
        """Get list of valid chromosome names."""
        return list(CHROMOSOME_SIZES.keys())


# Singleton instance
_ucsc_service: Optional[UCSCService] = None


def get_ucsc_service() -> UCSCService:
    """Get or create the UCSC service singleton."""
    global _ucsc_service
    if _ucsc_service is None:
        _ucsc_service = UCSCService()
    return _ucsc_service
