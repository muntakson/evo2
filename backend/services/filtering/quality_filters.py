"""
Quality Control Filters

Tier 1 filtering: Basic quality checks for generated phage genomes.
"""
import logging
import re
from typing import Dict, Optional

logger = logging.getLogger(__name__)


class QualityControlFilters:
    """Quality control filters for phage sequences."""

    def __init__(self):
        self.min_length = 4000
        self.max_length = 6000
        self.min_gc = 30.0
        self.max_gc = 65.0
        self.max_homopolymer = 10
        self.min_predicted_genes = 7

    def check_length(self, sequence: str) -> bool:
        """Check if sequence length is within acceptable range."""
        length = len(sequence)
        return self.min_length <= length <= self.max_length

    def check_gc_content(self, sequence: str) -> float:
        """
        Calculate and check GC content.

        Returns:
            GC content percentage
        """
        if not sequence:
            return 0.0

        gc_count = sequence.count('G') + sequence.count('C')
        gc_content = (gc_count / len(sequence)) * 100.0

        return gc_content

    def check_homopolymers(self, sequence: str) -> Dict[str, any]:
        """
        Check for long homopolymer runs.

        Returns:
            Dict with has_homopolymers and max_length
        """
        max_run = 0
        current_run = 1
        prev_base = None

        for base in sequence:
            if base == prev_base:
                current_run += 1
                max_run = max(max_run, current_run)
            else:
                current_run = 1
            prev_base = base

        return {
            'has_homopolymers': max_run > self.max_homopolymer,
            'max_homopolymer_length': max_run
        }

    def check_all(self, sequence: str, num_predicted_genes: Optional[int] = None) -> Dict[str, any]:
        """
        Run all quality checks.

        Args:
            sequence: DNA sequence
            num_predicted_genes: Number of genes predicted (if available)

        Returns:
            Dict with quality check results
        """
        # Length check
        length_ok = self.check_length(sequence)

        # GC content check
        gc_content = self.check_gc_content(sequence)
        gc_ok = self.min_gc <= gc_content <= self.max_gc

        # Homopolymer check
        homopoly_result = self.check_homopolymers(sequence)
        homopoly_ok = not homopoly_result['has_homopolymers']

        # Gene count check (if provided)
        genes_ok = True
        if num_predicted_genes is not None:
            genes_ok = num_predicted_genes >= self.min_predicted_genes

        # Overall pass
        passed = length_ok and gc_ok and homopoly_ok and genes_ok

        return {
            'passed': passed,
            'length': len(sequence),
            'length_ok': length_ok,
            'gc_content': gc_content,
            'gc_ok': gc_ok,
            'has_homopolymers': homopoly_result['has_homopolymers'],
            'max_homopolymer_length': homopoly_result['max_homopolymer_length'],
            'homopolymer_ok': homopoly_ok,
            'num_predicted_genes': num_predicted_genes,
            'genes_ok': genes_ok
        }

    def estimate_gene_count(self, sequence: str, use_orf_predictor: bool = False) -> int:
        """
        Estimate number of genes based on ORF prediction.

        Args:
            sequence: DNA sequence
            use_orf_predictor: If True, use custom ORF predictor (slower but more accurate)

        Returns:
            Estimated gene count
        """
        if use_orf_predictor:
            try:
                from .orf_predictor import PhageORFPredictor
                predictor = PhageORFPredictor()
                orfs = predictor.predict_orfs(sequence)
                return len(orfs)
            except Exception as e:
                logger.warning(f"ORF predictor failed, using simple estimation: {e}")
                # Fall back to simple method

        # Simple ORF finding (not accurate for overlapping genes)
        start_codons = ['ATG', 'GTG', 'TTG']
        stop_codons = ['TAA', 'TAG', 'TGA']

        orfs = []

        for frame in range(3):
            for start_codon in start_codons:
                pos = frame
                while pos < len(sequence) - 3:
                    codon = sequence[pos:pos+3]

                    if codon == start_codon:
                        # Look for stop codon
                        stop_pos = pos + 3
                        while stop_pos < len(sequence) - 3:
                            stop_codon = sequence[stop_pos:stop_pos+3]
                            if stop_codon in stop_codons:
                                orf_length = stop_pos - pos
                                if orf_length >= 150:  # Min 50 amino acids
                                    orfs.append((pos, stop_pos, frame))
                                break
                            stop_pos += 3

                    pos += 3

        # Remove overlapping ORFs (keep longest)
        filtered_orfs = []
        for orf in sorted(orfs, key=lambda x: x[1] - x[0], reverse=True):
            overlaps = False
            for existing in filtered_orfs:
                if not (orf[1] < existing[0] or orf[0] > existing[1]):
                    overlaps = True
                    break
            if not overlaps:
                filtered_orfs.append(orf)

        return len(filtered_orfs)
