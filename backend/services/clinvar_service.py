"""
NCBI ClinVar E-utilities Integration

Fetches clinical significance annotations for variants.
Documentation: https://www.ncbi.nlm.nih.gov/books/NBK25500/
"""
import asyncio
import logging
import time
from typing import Optional

import httpx

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

EUTILS_BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"


class ClinVarService:
    """Service for interacting with NCBI ClinVar via E-utilities."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        email: str = None
    ):
        self.api_key = api_key or settings.ncbi_api_key
        self.email = email or settings.ncbi_email
        self.last_request = 0.0
        # Rate limit: 3 req/sec without key, 10 with key
        self.min_interval = 0.1 if self.api_key else settings.clinvar_min_request_interval
        self.client = httpx.AsyncClient(timeout=30)

    async def close(self):
        """Close the HTTP client."""
        await self.client.aclose()

    async def _rate_limit(self):
        """Enforce rate limiting."""
        elapsed = time.time() - self.last_request
        if elapsed < self.min_interval:
            await asyncio.sleep(self.min_interval - elapsed)
        self.last_request = time.time()

    def _build_params(self, **kwargs) -> dict:
        """Build request parameters with API key and email."""
        params = {'email': self.email, **kwargs}
        if self.api_key:
            params['api_key'] = self.api_key
        return params

    async def search_variant_by_position(
        self,
        chromosome: str,
        position: int,
        assembly: str = "GRCh38"
    ) -> Optional[list[str]]:
        """
        Search ClinVar for variants at a chromosomal position.

        Args:
            chromosome: Chromosome (without 'chr' prefix)
            position: 1-based genomic position
            assembly: Genome assembly (GRCh38 or GRCh37)

        Returns:
            List of ClinVar variation IDs or None on error
        """
        await self._rate_limit()

        # Remove 'chr' prefix for ClinVar
        chrom = chromosome.replace('chr', '')

        # Build search term
        chrpos_field = 'chrpos38' if assembly == 'GRCh38' else 'chrpos37'
        term = f'{chrom}[chr] AND {position}:{position}[{chrpos_field}]'

        params = self._build_params(
            db='clinvar',
            term=term,
            retmode='json'
        )

        try:
            response = await self.client.get(f"{EUTILS_BASE}/esearch.fcgi", params=params)
            response.raise_for_status()
            data = response.json()

            id_list = data.get('esearchresult', {}).get('idlist', [])
            return id_list if id_list else None

        except Exception as e:
            logger.error(f"ClinVar search error: {e}")
            return None

    async def search_variant_by_gene(
        self,
        gene_symbol: str,
        limit: int = 100
    ) -> Optional[list[str]]:
        """
        Search ClinVar for variants in a gene.

        Args:
            gene_symbol: Gene symbol (e.g., 'BRCA1')
            limit: Maximum results to return

        Returns:
            List of ClinVar variation IDs or None on error
        """
        await self._rate_limit()

        params = self._build_params(
            db='clinvar',
            term=f'{gene_symbol}[gene]',
            retmode='json',
            retmax=limit
        )

        try:
            response = await self.client.get(f"{EUTILS_BASE}/esearch.fcgi", params=params)
            response.raise_for_status()
            data = response.json()

            return data.get('esearchresult', {}).get('idlist', [])

        except Exception as e:
            logger.error(f"ClinVar gene search error: {e}")
            return None

    async def get_variant_summary(self, variation_id: str) -> Optional[dict]:
        """
        Get summary information for a ClinVar variant.

        Args:
            variation_id: ClinVar variation ID

        Returns:
            Dict with variant information or None on error
        """
        await self._rate_limit()

        params = self._build_params(
            db='clinvar',
            id=variation_id,
            retmode='json'
        )

        try:
            response = await self.client.get(f"{EUTILS_BASE}/esummary.fcgi", params=params)
            response.raise_for_status()
            data = response.json()

            result = data.get('result', {}).get(variation_id, {})

            if not result or 'error' in result:
                return None

            # Extract clinical significance
            clin_sig = result.get('clinical_significance', {})
            genes = result.get('genes', [])

            return {
                'clinvar_id': variation_id,
                'clinvar_accession': result.get('accession'),
                'title': result.get('title'),
                'clinical_significance': clin_sig.get('description') if isinstance(clin_sig, dict) else clin_sig,
                'review_status': clin_sig.get('review_status') if isinstance(clin_sig, dict) else None,
                'gene_symbol': genes[0].get('symbol') if genes else None,
                'variant_type': result.get('variant_type'),
                'molecular_consequence': result.get('molecular_consequence'),
                'protein_change': result.get('protein_change'),
            }

        except Exception as e:
            logger.error(f"ClinVar summary error: {e}")
            return None

    async def get_variants_summary(self, variation_ids: list[str]) -> list[dict]:
        """
        Get summary information for multiple ClinVar variants.

        Args:
            variation_ids: List of ClinVar variation IDs

        Returns:
            List of variant info dicts
        """
        results = []
        for var_id in variation_ids:
            summary = await self.get_variant_summary(var_id)
            if summary:
                results.append(summary)
        return results

    async def get_gene_variants(
        self,
        gene_symbol: str,
        significance_filter: Optional[list[str]] = None,
        limit: int = 50
    ) -> list[dict]:
        """
        Get variants for a gene with optional significance filter.

        Args:
            gene_symbol: Gene symbol
            significance_filter: List of significances to include (e.g., ['Pathogenic', 'Likely pathogenic'])
            limit: Maximum variants to return

        Returns:
            List of variant summary dicts
        """
        var_ids = await self.search_variant_by_gene(gene_symbol, limit=limit * 2)

        if not var_ids:
            return []

        variants = await self.get_variants_summary(var_ids[:limit])

        if significance_filter:
            variants = [
                v for v in variants
                if v.get('clinical_significance') and
                any(sig.lower() in v['clinical_significance'].lower() for sig in significance_filter)
            ]

        return variants[:limit]

    def normalize_significance(self, significance: str) -> str:
        """
        Normalize ClinVar significance to simple categories.

        Returns one of: 'pathogenic', 'benign', 'uncertain', 'conflicting', 'other'
        """
        if not significance:
            return 'other'

        sig_lower = significance.lower()

        if 'pathogenic' in sig_lower and 'benign' not in sig_lower:
            return 'pathogenic'
        elif 'benign' in sig_lower and 'pathogenic' not in sig_lower:
            return 'benign'
        elif 'uncertain' in sig_lower or 'vus' in sig_lower:
            return 'uncertain'
        elif 'conflicting' in sig_lower:
            return 'conflicting'
        else:
            return 'other'


# Singleton instance
_clinvar_service: Optional[ClinVarService] = None


def get_clinvar_service() -> ClinVarService:
    """Get or create the ClinVar service singleton."""
    global _clinvar_service
    if _clinvar_service is None:
        _clinvar_service = ClinVarService()
    return _clinvar_service
