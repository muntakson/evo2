"""
Filter Pipeline

Orchestrates three-tier filtering: Quality → Tropism → Diversity
"""
import logging
from typing import List, Dict, Optional
from dataclasses import dataclass

from .quality_filters import QualityControlFilters
from .tropism_filters import TropismFilters
from .diversity_filters import DiversityFilters

logger = logging.getLogger(__name__)


@dataclass
class FilterResult:
    """Result from filtering a single sequence."""
    sequence_id: str
    passed_quality: bool
    passed_tropism: bool
    passed_diversity: bool
    quality_metrics: Dict
    tropism_metrics: Dict
    diversity_metrics: Dict


class FilterPipeline:
    """
    Three-tier filtering pipeline for phage sequences.

    Tier 1: Quality Control
    - Length (4-6 kb)
    - GC content (30-65%)
    - No long homopolymers (>10 bp)
    - ≥7 predicted protein hits

    Tier 2: Tropism Specificity
    - Spike protein ≥60% identity to ΦX174

    Tier 3: Diversity (optional)
    - AAI <95%
    - Gene count: 10-12
    - Architecture score ≤0.9
    """

    def __init__(self):
        self.quality_filters = QualityControlFilters()
        self.tropism_filters = TropismFilters()
        self.diversity_filters = DiversityFilters()

        self.stats = {
            'total': 0,
            'passed_quality': 0,
            'passed_tropism': 0,
            'passed_diversity': 0
        }

    def filter_sequence(
        self,
        sequence: str,
        sequence_id: str,
        apply_quality: bool = True,
        apply_tropism: bool = True,
        apply_diversity: bool = True
    ) -> FilterResult:
        """
        Filter a single sequence through all tiers.

        Args:
            sequence: DNA sequence
            sequence_id: Unique identifier
            apply_quality: Apply quality filters
            apply_tropism: Apply tropism filters
            apply_diversity: Apply diversity filters

        Returns:
            FilterResult object
        """
        self.stats['total'] += 1

        # Tier 1: Quality Control
        passed_quality = True
        quality_metrics = {}

        if apply_quality:
            # Estimate gene count
            num_genes = self.quality_filters.estimate_gene_count(sequence)

            quality_metrics = self.quality_filters.check_all(sequence, num_genes)
            passed_quality = quality_metrics['passed']

            if passed_quality:
                self.stats['passed_quality'] += 1
        else:
            # Still calculate metrics but don't filter
            num_genes = self.quality_filters.estimate_gene_count(sequence)
            quality_metrics = {
                'passed': True,
                'length': len(sequence),
                'gc_content': self.quality_filters.check_gc_content(sequence),
                'num_predicted_genes': num_genes
            }

        # Tier 2: Tropism (only if passed quality or quality disabled)
        passed_tropism = True
        tropism_metrics = {}

        if (passed_quality or not apply_quality) and apply_tropism:
            tropism_metrics = self.tropism_filters.check_tropism(sequence)
            passed_tropism = tropism_metrics['passed']

            if passed_tropism:
                self.stats['passed_tropism'] += 1
        else:
            tropism_metrics = {'passed': not apply_tropism}

        # Tier 3: Diversity (only if passed previous tiers or disabled)
        passed_diversity = True
        diversity_metrics = {}

        if (passed_quality or not apply_quality) and \
           (passed_tropism or not apply_tropism) and \
           apply_diversity:

            num_genes = quality_metrics.get('num_predicted_genes', 11)
            diversity_metrics = self.diversity_filters.check_diversity(
                sequence=sequence,
                num_genes=num_genes
            )
            passed_diversity = diversity_metrics['passed']

            if passed_diversity:
                self.stats['passed_diversity'] += 1
        else:
            diversity_metrics = {'passed': not apply_diversity}

        return FilterResult(
            sequence_id=sequence_id,
            passed_quality=passed_quality,
            passed_tropism=passed_tropism,
            passed_diversity=passed_diversity,
            quality_metrics=quality_metrics,
            tropism_metrics=tropism_metrics,
            diversity_metrics=diversity_metrics
        )

    def filter_batch(
        self,
        sequences: List[tuple],  # List of (id, sequence) tuples
        apply_quality: bool = True,
        apply_tropism: bool = True,
        apply_diversity: bool = True,
        callback: Optional[callable] = None
    ) -> List[FilterResult]:
        """
        Filter a batch of sequences.

        Args:
            sequences: List of (sequence_id, sequence) tuples
            apply_quality: Apply quality filters
            apply_tropism: Apply tropism filters
            apply_diversity: Apply diversity filters
            callback: Optional callback for progress updates

        Returns:
            List of FilterResult objects
        """
        results = []
        total = len(sequences)

        for idx, (seq_id, sequence) in enumerate(sequences):
            result = self.filter_sequence(
                sequence=sequence,
                sequence_id=seq_id,
                apply_quality=apply_quality,
                apply_tropism=apply_tropism,
                apply_diversity=apply_diversity
            )

            results.append(result)

            # Progress callback
            if callback and (idx + 1) % 10 == 0:
                callback({
                    'stage': 'filtering',
                    'progress': (idx + 1) / total,
                    'sequences_processed': idx + 1,
                    'total': total
                })

        return results

    def get_stats(self) -> Dict:
        """
        Get filtering statistics.

        Returns:
            Dict with retention rates and counts
        """
        total = self.stats['total']

        if total == 0:
            return {
                'total_generated': 0,
                'passed_quality': 0,
                'passed_tropism': 0,
                'passed_diversity': 0,
                'retention_quality': 0.0,
                'retention_tropism': 0.0,
                'retention_diversity': 0.0
            }

        return {
            'total_generated': total,
            'passed_quality': self.stats['passed_quality'],
            'passed_tropism': self.stats['passed_tropism'],
            'passed_diversity': self.stats['passed_diversity'],
            'retention_quality': (self.stats['passed_quality'] / total) * 100,
            'retention_tropism': (self.stats['passed_tropism'] / total) * 100,
            'retention_diversity': (self.stats['passed_diversity'] / total) * 100
        }

    def reset_stats(self):
        """Reset statistics counters."""
        self.stats = {
            'total': 0,
            'passed_quality': 0,
            'passed_tropism': 0,
            'passed_diversity': 0
        }
