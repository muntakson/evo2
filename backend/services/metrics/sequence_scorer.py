"""
Sequence Scoring and Metrics

Calculate comprehensive metrics for generated phage sequences including
Evo2 scores, perplexity, and quality indicators.
"""
import logging
import math
from typing import Dict, Optional
from models.evo2_model import evo2_model

logger = logging.getLogger(__name__)


class SequenceScorer:
    """Calculate scores and metrics for phage sequences."""

    def __init__(self, model=None):
        """
        Initialize scorer.

        Args:
            model: Evo2 model instance (defaults to global singleton)
        """
        self.model = model or evo2_model

    def calculate_evo2_score(self, sequence: str) -> Dict[str, float]:
        """
        Calculate Evo2 log probability score and perplexity.

        Args:
            sequence: DNA sequence

        Returns:
            Dict with evo2_score and evo2_perplexity
        """
        if not self.model.is_ready:
            logger.warning("Evo2 model not ready, returning default scores")
            return {
                'evo2_score': 0.0,
                'evo2_perplexity': 0.0
            }

        try:
            # Get mean log probability
            log_prob = self.model.score_sequence(sequence)

            # Calculate perplexity: exp(-log_prob)
            perplexity = math.exp(-log_prob) if log_prob < 0 else 1.0

            return {
                'evo2_score': log_prob,
                'evo2_perplexity': perplexity
            }

        except Exception as e:
            logger.error(f"Error calculating Evo2 score: {e}")
            return {
                'evo2_score': 0.0,
                'evo2_perplexity': 0.0
            }

    def calculate_kmer_diversity(self, sequence: str, k: int = 6) -> float:
        """
        Calculate k-mer diversity score.

        Higher diversity indicates less repetitive sequence.

        Args:
            sequence: DNA sequence
            k: K-mer length

        Returns:
            Diversity score (0-1)
        """
        if len(sequence) < k:
            return 0.0

        # Count unique k-mers
        kmers = set()
        for i in range(len(sequence) - k + 1):
            kmers.add(sequence[i:i+k])

        # Calculate diversity as fraction of possible k-mers
        possible_kmers = len(sequence) - k + 1
        diversity = len(kmers) / possible_kmers if possible_kmers > 0 else 0.0

        return diversity

    def calculate_complexity_score(self, sequence: str) -> float:
        """
        Calculate sequence complexity using Shannon entropy.

        Args:
            sequence: DNA sequence

        Returns:
            Complexity score (0-2, where 2 is maximum for DNA)
        """
        if not sequence:
            return 0.0

        # Count base frequencies
        counts = {'A': 0, 'C': 0, 'G': 0, 'T': 0}
        for base in sequence:
            if base in counts:
                counts[base] += 1

        total = sum(counts.values())
        if total == 0:
            return 0.0

        # Calculate Shannon entropy
        entropy = 0.0
        for count in counts.values():
            if count > 0:
                p = count / total
                entropy -= p * math.log2(p)

        return entropy

    def calculate_codon_usage_bias(self, sequence: str) -> float:
        """
        Calculate codon usage bias.

        Lower values indicate more biased (optimized) codon usage.

        Args:
            sequence: DNA sequence

        Returns:
            Codon usage bias score
        """
        if len(sequence) < 3:
            return 0.0

        # Count codon frequencies
        codon_counts = {}
        for i in range(0, len(sequence) - 2, 3):
            codon = sequence[i:i+3]
            if len(codon) == 3:
                codon_counts[codon] = codon_counts.get(codon, 0) + 1

        if not codon_counts:
            return 0.0

        # Calculate effective number of codons (ENC-like metric)
        # Simplified version
        total_codons = sum(codon_counts.values())
        unique_codons = len(codon_counts)

        bias = unique_codons / 61.0  # 61 sense codons

        return bias

    def calculate_all_metrics(
        self,
        sequence: str,
        calculate_evo_score: bool = True
    ) -> Dict[str, Optional[float]]:
        """
        Calculate all sequence metrics.

        Args:
            sequence: DNA sequence
            calculate_evo_score: Whether to calculate Evo2 score (expensive)

        Returns:
            Dict with all metrics
        """
        metrics = {}

        # Evo2 scores (optional, expensive)
        if calculate_evo_score and self.model.is_ready:
            evo_metrics = self.calculate_evo2_score(sequence)
            metrics.update(evo_metrics)
        else:
            metrics['evo2_score'] = None
            metrics['evo2_perplexity'] = None

        # Other metrics
        metrics['kmer_diversity'] = self.calculate_kmer_diversity(sequence, k=6)
        metrics['complexity_score'] = self.calculate_complexity_score(sequence)
        metrics['codon_usage_bias'] = self.calculate_codon_usage_bias(sequence)

        return metrics

    def assess_quality(self, metrics: Dict[str, Optional[float]]) -> str:
        """
        Assess overall sequence quality based on metrics.

        Args:
            metrics: Dict of calculated metrics

        Returns:
            Quality assessment: 'high', 'medium', or 'low'
        """
        score = 0

        # Complexity should be reasonable (not too low, not too high)
        complexity = metrics.get('complexity_score', 0)
        if 1.5 <= complexity <= 1.95:
            score += 1

        # K-mer diversity should be high
        kmer_div = metrics.get('kmer_diversity', 0)
        if kmer_div > 0.7:
            score += 1

        # Evo2 score (if available)
        evo_score = metrics.get('evo2_score')
        if evo_score is not None:
            # Typical range for biological sequences: -0.01 to 0.001
            if evo_score > -0.01:
                score += 1

        # Classify
        if score >= 2:
            return 'high'
        elif score >= 1:
            return 'medium'
        else:
            return 'low'
