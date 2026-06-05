"""
Variants API Router

Handles variant submission and retrieval.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel

from database import get_db
from routers.auth import get_current_user, get_optional_user
from models.variant_scorer import validate_variant, format_variant_notation
from services.ucsc_service import get_ucsc_service

router = APIRouter(prefix="/api/variants", tags=["variants"])


class VariantCreate(BaseModel):
    chromosome: str
    position: int
    ref_allele: str
    alt_allele: str
    assembly: str = "hg38"
    gene_symbol: Optional[str] = None
    hgvs_notation: Optional[str] = None
    rs_id: Optional[str] = None


class VariantResponse(BaseModel):
    id: int
    chromosome: str
    position: int
    ref_allele: str
    alt_allele: str
    assembly: str
    gene_symbol: Optional[str]
    hgvs_notation: Optional[str]
    rs_id: Optional[str]
    notation: str
    created_at: str


class VariantValidation(BaseModel):
    valid: bool
    errors: list[str]
    reference_verified: Optional[bool] = None
    actual_reference: Optional[str] = None


@router.post("", response_model=VariantResponse, status_code=status.HTTP_201_CREATED)
async def create_variant(
    variant: VariantCreate,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
    ucsc_service=Depends(get_ucsc_service)
):
    """
    Submit a new variant for analysis.

    Validates the variant and verifies the reference allele against UCSC.
    """
    # Validate variant parameters
    errors = validate_variant(
        variant.chromosome,
        variant.position,
        variant.ref_allele,
        variant.alt_allele
    )

    if errors:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"errors": errors}
        )

    # Verify reference allele against UCSC
    matches, actual = await ucsc_service.verify_reference_allele(
        variant.chromosome,
        variant.position,
        variant.ref_allele,
        variant.assembly
    )

    if not matches:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "errors": [f"Reference allele mismatch: expected '{variant.ref_allele}', "
                          f"found '{actual}' at {variant.chromosome}:{variant.position}"]
            }
        )

    # Normalize chromosome
    chrom = variant.chromosome if variant.chromosome.startswith('chr') else f'chr{variant.chromosome}'

    # Insert variant
    cursor = await db.execute(
        """
        INSERT INTO variants (
            user_id, chromosome, position, ref_allele, alt_allele,
            assembly, gene_symbol, hgvs_notation, rs_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            current_user["id"], chrom, variant.position,
            variant.ref_allele.upper(), variant.alt_allele.upper(),
            variant.assembly, variant.gene_symbol,
            variant.hgvs_notation, variant.rs_id
        )
    )
    await db.commit()

    variant_id = cursor.lastrowid

    # Fetch the created variant
    cursor = await db.execute(
        "SELECT * FROM variants WHERE id = ?",
        (variant_id,)
    )
    row = await cursor.fetchone()

    return VariantResponse(
        id=row[0],
        chromosome=row[2],
        position=row[3],
        ref_allele=row[4],
        alt_allele=row[5],
        assembly=row[9],
        gene_symbol=row[6],
        hgvs_notation=row[7],
        rs_id=row[8],
        notation=format_variant_notation(row[2], row[3], row[4], row[5]),
        created_at=row[10]
    )


@router.get("/{variant_id}", response_model=VariantResponse)
async def get_variant(
    variant_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_optional_user)
):
    """Get a variant by ID."""
    cursor = await db.execute(
        "SELECT * FROM variants WHERE id = ?",
        (variant_id,)
    )
    row = await cursor.fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Variant not found"
        )

    return VariantResponse(
        id=row[0],
        chromosome=row[2],
        position=row[3],
        ref_allele=row[4],
        alt_allele=row[5],
        assembly=row[9],
        gene_symbol=row[6],
        hgvs_notation=row[7],
        rs_id=row[8],
        notation=format_variant_notation(row[2], row[3], row[4], row[5]),
        created_at=row[10]
    )


@router.get("", response_model=list[VariantResponse])
async def list_variants(
    gene: Optional[str] = Query(None, description="Filter by gene symbol"),
    chromosome: Optional[str] = Query(None, description="Filter by chromosome"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """List variants with optional filters."""
    query = "SELECT * FROM variants WHERE user_id = ?"
    params = [current_user["id"]]

    if gene:
        query += " AND gene_symbol = ?"
        params.append(gene)

    if chromosome:
        chrom = chromosome if chromosome.startswith('chr') else f'chr{chromosome}'
        query += " AND chromosome = ?"
        params.append(chrom)

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])

    cursor = await db.execute(query, params)
    rows = await cursor.fetchall()

    return [
        VariantResponse(
            id=row[0],
            chromosome=row[2],
            position=row[3],
            ref_allele=row[4],
            alt_allele=row[5],
            assembly=row[9],
            gene_symbol=row[6],
            hgvs_notation=row[7],
            rs_id=row[8],
            notation=format_variant_notation(row[2], row[3], row[4], row[5]),
            created_at=row[10]
        )
        for row in rows
    ]


@router.post("/validate", response_model=VariantValidation)
async def validate_variant_endpoint(
    variant: VariantCreate,
    ucsc_service=Depends(get_ucsc_service)
):
    """
    Validate a variant without saving it.

    Checks format and verifies reference allele against the genome.
    """
    # Basic validation
    errors = validate_variant(
        variant.chromosome,
        variant.position,
        variant.ref_allele,
        variant.alt_allele
    )

    if errors:
        return VariantValidation(
            valid=False,
            errors=errors,
            reference_verified=False
        )

    # Verify reference allele
    matches, actual = await ucsc_service.verify_reference_allele(
        variant.chromosome,
        variant.position,
        variant.ref_allele,
        variant.assembly
    )

    if not matches:
        return VariantValidation(
            valid=False,
            errors=[f"Reference allele mismatch: expected '{variant.ref_allele}', found '{actual}'"],
            reference_verified=False,
            actual_reference=actual
        )

    return VariantValidation(
        valid=True,
        errors=[],
        reference_verified=True,
        actual_reference=actual
    )


@router.delete("/{variant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_variant(
    variant_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Delete a variant."""
    # Check ownership
    cursor = await db.execute(
        "SELECT user_id FROM variants WHERE id = ?",
        (variant_id,)
    )
    row = await cursor.fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Variant not found"
        )

    if row[0] != current_user["id"] and not current_user.get("is_admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this variant"
        )

    await db.execute("DELETE FROM variants WHERE id = ?", (variant_id,))
    await db.commit()
