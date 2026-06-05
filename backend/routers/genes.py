"""
Genes API Router

Handles gene browsing and variant lookup by gene.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from database import get_db
from config import CHROMOSOME_SIZES
from services.clinvar_service import get_clinvar_service

router = APIRouter(prefix="/api", tags=["genes"])


class ChromosomeInfo(BaseModel):
    name: str
    size: int
    display_name: str


class GeneInfo(BaseModel):
    symbol: str
    name: Optional[str] = None
    chromosome: str
    start_position: int
    end_position: int
    strand: Optional[str] = None


class ClinVarVariant(BaseModel):
    clinvar_id: str
    title: Optional[str] = None
    clinical_significance: Optional[str] = None
    gene_symbol: Optional[str] = None
    variant_type: Optional[str] = None
    protein_change: Optional[str] = None


@router.get("/chromosomes", response_model=list[ChromosomeInfo])
async def list_chromosomes():
    """Get list of chromosomes with their sizes."""
    chromosomes = []
    for name, size in CHROMOSOME_SIZES.items():
        # Create display name
        display = name.replace('chr', '')
        if display == 'M':
            display = 'MT (Mitochondrial)'

        chromosomes.append(ChromosomeInfo(
            name=name,
            size=size,
            display_name=display
        ))

    # Sort: numeric chromosomes first, then X, Y, M
    def sort_key(c):
        name = c.name.replace('chr', '')
        if name.isdigit():
            return (0, int(name))
        elif name == 'X':
            return (1, 0)
        elif name == 'Y':
            return (1, 1)
        else:
            return (2, 0)

    return sorted(chromosomes, key=sort_key)


@router.get("/genes/search", response_model=list[GeneInfo])
async def search_genes(
    q: str = Query(..., min_length=1, description="Search query"),
    limit: int = Query(20, ge=1, le=100),
    db=Depends(get_db)
):
    """
    Search for genes by symbol or name.

    Note: This searches the local cache. For full gene data,
    consider integrating with NCBI Gene database.
    """
    # Search local cache
    cursor = await db.execute(
        """
        SELECT symbol, name, chromosome, start_position, end_position, strand
        FROM genes
        WHERE symbol LIKE ? OR name LIKE ?
        ORDER BY symbol
        LIMIT ?
        """,
        (f'{q}%', f'%{q}%', limit)
    )
    rows = await cursor.fetchall()

    if rows:
        return [
            GeneInfo(
                symbol=row[0],
                name=row[1],
                chromosome=row[2],
                start_position=row[3],
                end_position=row[4],
                strand=row[5]
            )
            for row in rows
        ]

    # If no local results, return empty (could integrate with NCBI Gene API here)
    return []


@router.get("/genes/{symbol}", response_model=GeneInfo)
async def get_gene(
    symbol: str,
    db=Depends(get_db)
):
    """Get gene information by symbol."""
    cursor = await db.execute(
        """
        SELECT symbol, name, chromosome, start_position, end_position, strand
        FROM genes
        WHERE symbol = ? COLLATE NOCASE
        """,
        (symbol,)
    )
    row = await cursor.fetchone()

    if not row:
        raise HTTPException(
            status_code=404,
            detail=f"Gene '{symbol}' not found in local cache. "
                   "Note: Only previously queried genes are cached."
        )

    return GeneInfo(
        symbol=row[0],
        name=row[1],
        chromosome=row[2],
        start_position=row[3],
        end_position=row[4],
        strand=row[5]
    )


@router.get("/genes/{symbol}/variants", response_model=list[ClinVarVariant])
async def get_gene_variants(
    symbol: str,
    significance: Optional[str] = Query(
        None,
        description="Filter by significance (pathogenic, benign, uncertain)"
    ),
    limit: int = Query(50, ge=1, le=200),
    clinvar_service=Depends(get_clinvar_service)
):
    """
    Get known ClinVar variants for a gene.

    Fetches directly from ClinVar E-utilities.
    """
    # Build significance filter
    sig_filter = None
    if significance:
        if significance.lower() == 'pathogenic':
            sig_filter = ['Pathogenic', 'Likely pathogenic']
        elif significance.lower() == 'benign':
            sig_filter = ['Benign', 'Likely benign']
        elif significance.lower() == 'uncertain':
            sig_filter = ['Uncertain significance', 'VUS']

    variants = await clinvar_service.get_gene_variants(
        symbol,
        significance_filter=sig_filter,
        limit=limit
    )

    return [
        ClinVarVariant(
            clinvar_id=v.get('clinvar_id', ''),
            title=v.get('title'),
            clinical_significance=v.get('clinical_significance'),
            gene_symbol=v.get('gene_symbol'),
            variant_type=v.get('variant_type'),
            protein_change=v.get('protein_change')
        )
        for v in variants
    ]


@router.get("/sequence/{chromosome}/{start}/{end}")
async def get_sequence(
    chromosome: str,
    start: int,
    end: int,
    assembly: str = Query("hg38")
):
    """
    Get reference sequence for a genomic region.

    Proxies requests to UCSC Genome Browser API.
    """
    from ..services.ucsc_service import get_ucsc_service

    ucsc = get_ucsc_service()
    sequence = await ucsc.fetch_sequence(chromosome, start, end, assembly)

    if sequence is None:
        raise HTTPException(
            status_code=404,
            detail="Failed to fetch sequence from UCSC"
        )

    return {
        "chromosome": ucsc.normalize_chromosome(chromosome),
        "start": start,
        "end": end,
        "length": len(sequence),
        "sequence": sequence
    }


@router.post("/genes/cache", response_model=GeneInfo)
async def cache_gene(
    gene: GeneInfo,
    db=Depends(get_db)
):
    """
    Add or update a gene in the local cache.

    Useful for populating commonly used genes.
    """
    await db.execute(
        """
        INSERT OR REPLACE INTO genes (
            symbol, name, chromosome, start_position, end_position, strand
        ) VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            gene.symbol.upper(),
            gene.name,
            gene.chromosome,
            gene.start_position,
            gene.end_position,
            gene.strand
        )
    )
    await db.commit()

    return gene


# Pre-populate with common cancer genes
COMMON_GENES = [
    GeneInfo(symbol="BRCA1", name="BRCA1 DNA Repair Associated", chromosome="chr17", start_position=43044295, end_position=43170245, strand="-"),
    GeneInfo(symbol="BRCA2", name="BRCA2 DNA Repair Associated", chromosome="chr13", start_position=32315086, end_position=32400266, strand="+"),
    GeneInfo(symbol="TP53", name="Tumor Protein P53", chromosome="chr17", start_position=7668421, end_position=7687490, strand="-"),
    GeneInfo(symbol="EGFR", name="Epidermal Growth Factor Receptor", chromosome="chr7", start_position=55019017, end_position=55211628, strand="+"),
    GeneInfo(symbol="KRAS", name="KRAS Proto-Oncogene", chromosome="chr12", start_position=25205246, end_position=25250929, strand="-"),
    GeneInfo(symbol="BRAF", name="B-Raf Proto-Oncogene", chromosome="chr7", start_position=140719327, end_position=140924929, strand="-"),
    GeneInfo(symbol="PIK3CA", name="Phosphatidylinositol-4,5-Bisphosphate 3-Kinase Catalytic Subunit Alpha", chromosome="chr3", start_position=179148114, end_position=179240093, strand="+"),
    GeneInfo(symbol="PTEN", name="Phosphatase And Tensin Homolog", chromosome="chr10", start_position=87863113, end_position=87971930, strand="+"),
]


@router.post("/genes/seed-common")
async def seed_common_genes(db=Depends(get_db)):
    """Seed the database with common cancer-related genes."""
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

    return {"message": f"Seeded {len(COMMON_GENES)} common genes"}
