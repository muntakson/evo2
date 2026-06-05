"""
Variant Effect Prediction Logic

Implements pathogenicity prediction based on delta scores
with confidence estimation using thresholds from BRCA1 analysis.
"""
import math
from typing import Tuple

from config import get_settings

settings = get_settings()

# Constants from reference implementation (BRCA1 ROC analysis)
PATHOGENICITY_THRESHOLD = settings.pathogenicity_threshold  # -0.0009178519
LOF_STD = settings.lof_std  # 0.0015140239 (Loss of function std dev)
FUNC_STD = settings.func_std  # 0.0009016589 (Functional std dev)


def predict_pathogenicity(delta_score: float) -> dict:
    """
    Predict pathogenicity based on delta score.

    Lower delta scores (more negative) indicate more deleterious variants.
    The threshold was optimized using ROC analysis on BRCA1 variants.

    Args:
        delta_score: Difference between variant and reference log-likelihoods

    Returns:
        Dict with prediction, confidence_score, confidence_level, std_devs_from_threshold
    """
    # Determine pathogenicity
    if delta_score <= PATHOGENICITY_THRESHOLD:
        prediction = 'pathogenic'
        # Calculate confidence as standard deviations below threshold
        std_devs = abs(delta_score - PATHOGENICITY_THRESHOLD) / LOF_STD
    else:
        prediction = 'benign'
        # Calculate confidence as standard deviations above threshold
        std_devs = abs(delta_score - PATHOGENICITY_THRESHOLD) / FUNC_STD

    # Normalize confidence to 0-1 range using sigmoid-like function
    # This gives ~0.5 at 1 std dev, ~0.73 at 2 std devs, ~0.88 at 3 std devs
    confidence_score = 1 - (1 / (1 + math.exp(std_devs - 1)))

    # Assign confidence level
    if std_devs >= 3:
        confidence_level = 'high'
    elif std_devs >= 1.5:
        confidence_level = 'medium'
    else:
        confidence_level = 'low'

    return {
        'prediction': prediction,
        'confidence_score': round(confidence_score, 4),
        'confidence_level': confidence_level,
        'std_devs_from_threshold': round(std_devs, 4),
        'threshold_used': PATHOGENICITY_THRESHOLD
    }


def create_variant_window(
    ref_sequence: str,
    variant_position: int,
    ref_allele: str,
    alt_allele: str,
    window_size: int = 8192
) -> Tuple[str, str, int, int]:
    """
    Create reference and variant sequences with the variant centered in a window.

    Args:
        ref_sequence: Full reference sequence from UCSC
        variant_position: 0-based position in ref_sequence where variant occurs
        ref_allele: Reference allele (e.g., 'A')
        alt_allele: Alternate allele (e.g., 'G')
        window_size: Total window size in bp (default 8192)

    Returns:
        Tuple of (ref_window, var_window, window_start, window_end)

    Raises:
        ValueError: If variant position is out of range or alleles don't match
    """
    if variant_position < 0 or variant_position >= len(ref_sequence):
        raise ValueError(f"Variant position {variant_position} out of range for sequence of length {len(ref_sequence)}")

    # Verify reference allele matches
    actual_ref = ref_sequence[variant_position:variant_position + len(ref_allele)]
    if actual_ref.upper() != ref_allele.upper():
        raise ValueError(f"Reference allele mismatch: expected '{ref_allele}', found '{actual_ref}'")

    half_window = window_size // 2

    # Calculate window boundaries, ensuring we stay within sequence bounds
    window_start = max(0, variant_position - half_window)
    window_end = min(len(ref_sequence), variant_position + half_window)

    # Adjust if window is smaller than desired (near sequence edges)
    if window_end - window_start < window_size:
        if window_start == 0:
            window_end = min(len(ref_sequence), window_size)
        elif window_end == len(ref_sequence):
            window_start = max(0, len(ref_sequence) - window_size)

    # Extract reference window
    ref_window = ref_sequence[window_start:window_end].upper()

    # Position of variant within the window
    pos_in_window = variant_position - window_start

    # Create variant window by substituting the allele
    var_window = (
        ref_window[:pos_in_window] +
        alt_allele.upper() +
        ref_window[pos_in_window + len(ref_allele):]
    )

    return ref_window, var_window, window_start, window_end


def validate_variant(
    chromosome: str,
    position: int,
    ref_allele: str,
    alt_allele: str
) -> list[str]:
    """
    Validate variant input parameters.

    Args:
        chromosome: Chromosome name (e.g., 'chr17' or '17')
        position: 1-based genomic position
        ref_allele: Reference allele
        alt_allele: Alternate allele

    Returns:
        List of validation error messages (empty if valid)
    """
    from config import CHROMOSOME_SIZES, VALID_BASES

    errors = []

    # Normalize chromosome name
    chrom = chromosome if chromosome.startswith('chr') else f'chr{chromosome}'

    # Check chromosome
    if chrom not in CHROMOSOME_SIZES:
        errors.append(f"Invalid chromosome: {chromosome}")
    else:
        # Check position
        if position < 1 or position > CHROMOSOME_SIZES[chrom]:
            errors.append(f"Position {position} out of range for {chrom} (1-{CHROMOSOME_SIZES[chrom]})")

    # Check alleles
    ref_upper = ref_allele.upper()
    alt_upper = alt_allele.upper()

    if not ref_upper:
        errors.append("Reference allele is required")
    elif not all(base in VALID_BASES for base in ref_upper):
        errors.append(f"Invalid reference allele: {ref_allele} (must be A, C, G, or T)")

    if not alt_upper:
        errors.append("Alternate allele is required")
    elif not all(base in VALID_BASES for base in alt_upper):
        errors.append(f"Invalid alternate allele: {alt_allele} (must be A, C, G, or T)")

    # Check that it's actually a variant
    if ref_upper == alt_upper:
        errors.append("Reference and alternate alleles are identical")

    return errors


def format_variant_notation(
    chromosome: str,
    position: int,
    ref_allele: str,
    alt_allele: str
) -> str:
    """
    Format variant in standard notation.

    Returns:
        String like 'chr17:43044295 A>G'
    """
    chrom = chromosome if chromosome.startswith('chr') else f'chr{chromosome}'
    return f"{chrom}:{position} {ref_allele}>{alt_allele}"
