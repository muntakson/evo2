"""
Diversity Filters

Tier 3 filtering: Evolutionary diversity checks.
Promotes novel sequences different from natural phages.
"""
import logging
import math
from typing import Dict, List, Optional
from collections import Counter

logger = logging.getLogger(__name__)


class DiversityFilters:
    """Diversity filters for phage sequences."""

    def __init__(self):
        self.max_aai = 95.0  # Maximum 95% average amino acid identity
        self.target_gene_counts = [10, 11, 12]  # ΦX174 has 11 genes
        self.max_architecture_score = 0.9

    def calculate_aai(self, sequence: str, reference_proteins: List[str]) -> float:
        """
        Calculate average amino acid identity to reference proteins.

        Args:
            sequence: Phage genome sequence
            reference_proteins: List of reference protein sequences

        Returns:
            Average amino acid identity percentage
        """
        # Simplified AAI calculation
        # Real implementation should:
        # 1. Predict all ORFs
        # 2. Translate to proteins
        # 3. Align each to references with BLAST/MMseqs2
        # 4. Average the identities

        # For now, return a simulated value based on sequence similarity
        # This would be replaced with actual BLAST results

        return 85.0  # Placeholder

    def calculate_shannon_diversity(self, sequence: str, window: int = 100) -> float:
        """
        Calculate Shannon diversity index across sequence windows.

        Higher diversity indicates more variable sequence composition.

        Args:
            sequence: DNA sequence
            window: Window size for diversity calculation

        Returns:
            Shannon diversity index
        """
        if len(sequence) < window:
            window = len(sequence)

        diversities = []

        for i in range(0, len(sequence) - window + 1, window):
            window_seq = sequence[i:i+window]
            counts = Counter(window_seq)
            total = len(window_seq)

            # Shannon entropy: H = -Σ(p * log(p))
            entropy = 0.0
            for count in counts.values():
                if count > 0:
                    p = count / total
                    entropy -= p * math.log2(p)

            diversities.append(entropy)

        return sum(diversities) / len(diversities) if diversities else 0.0

    def calculate_architecture_score(
        self,
        num_genes: int,
        gene_order: List[str],
        reference_order: List[str]
    ) -> float:
        """
        Calculate genetic architecture similarity score.

        From the paper: Uses Gaussian blur to compare gene order.
        Lower scores indicate more novel architecture.

        Args:
            num_genes: Number of genes in sequence
            gene_order: Ordered list of gene functions
            reference_order: Reference gene order (ΦX174)

        Returns:
            Architecture score (0-1, lower is more diverse)
        """
        # Simplified architecture scoring
        # Real implementation uses Gaussian blur method from paper

        if num_genes not in self.target_gene_counts:
            # Penalize very different gene counts
            gene_count_diff = min(abs(num_genes - gc) for gc in self.target_gene_counts)
            return min(1.0, 0.5 + (gene_count_diff * 0.1))

        # Compare gene order
        matches = 0
        max_len = min(len(gene_order), len(reference_order))

        for i in range(max_len):
            if gene_order[i] == reference_order[i]:
                matches += 1

        if max_len == 0:
            return 1.0

        score = matches / max_len
        return score

    def check_diversity(
        self,
        sequence: str,
        num_genes: int,
        reference_proteins: Optional[List[str]] = None
    ) -> Dict[str, any]:
        """
        Check evolutionary diversity criteria.

        Args:
            sequence: Phage genome sequence
            num_genes: Number of predicted genes
            reference_proteins: Reference protein sequences for AAI

        Returns:
            Dict with diversity check results
        """
        # AAI check
        if reference_proteins:
            aai = self.calculate_aai(sequence, reference_proteins)
        else:
            # Estimate based on sequence composition
            aai = 90.0  # Placeholder

        aai_ok = aai < self.max_aai

        # Gene count check
        gene_count_ok = num_genes in self.target_gene_counts

        # Shannon diversity
        shannon = self.calculate_shannon_diversity(sequence)

        # Architecture score (simplified)
        architecture_score = 0.7  # Placeholder
        architecture_ok = architecture_score <= self.max_architecture_score

        # Overall pass
        passed = aai_ok and (gene_count_ok or architecture_ok)

        return {
            'passed': passed,
            'avg_amino_acid_identity': aai,
            'aai_ok': aai_ok,
            'num_genes': num_genes,
            'gene_count_ok': gene_count_ok,
            'shannon_diversity': shannon,
            'architecture_score': architecture_score,
            'architecture_ok': architecture_ok
        }
