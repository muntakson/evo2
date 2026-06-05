"""
Phage Genome Generator

Orchestrates EVO2 model for generating bacteriophage genomes.
"""
import logging
from typing import List, Dict, Optional
from datetime import datetime

from models.evo2_model import evo2_model
from .prompt_builder import PromptBuilder

logger = logging.getLogger(__name__)


class GeneratedSequence:
    """Container for a generated phage sequence with metadata."""

    def __init__(
        self,
        sequence: str,
        identifier: str,
        prompt: str,
        temperature: float,
        generation_time: float
    ):
        self.sequence = sequence
        self.identifier = identifier
        self.prompt = prompt
        self.temperature = temperature
        self.generation_time = generation_time
        self.length = len(sequence)
        self.gc_content = self.calculate_gc()

    def calculate_gc(self) -> float:
        """Calculate GC content percentage."""
        if not self.sequence:
            return 0.0
        gc_count = self.sequence.count('G') + self.sequence.count('C')
        return (gc_count / len(self.sequence)) * 100.0


class PhageGenerator:
    """Generates phage genomes using EVO2."""

    def __init__(self, model=None):
        """
        Initialize generator.

        Args:
            model: EVO2 model instance (defaults to global singleton)
        """
        self.model = model or evo2_model
        self.prompt_builder = PromptBuilder()

    def generate_candidates(
        self,
        num_sequences: int = 100,
        prompt_length: int = 6,
        temperature: float = 0.8,
        target_length: int = 5386,
        batch_size: int = 10,
        callback: Optional[callable] = None
    ) -> List[GeneratedSequence]:
        """
        Generate phage genome candidates.

        From the paper:
        - Temperature 0.7-0.9: Optimal diversity + quality
        - Prompt length 4-9: Optimal for variation
        - Target length ~5386 bp (ΦX174 genome size)

        Args:
            num_sequences: Number of sequences to generate
            prompt_length: Length of prompt sequence (4-9 recommended)
            temperature: Sampling temperature (0.7-0.9 optimal)
            target_length: Target genome length in bp
            batch_size: Number of sequences per batch
            callback: Optional callback function for progress updates

        Returns:
            List of GeneratedSequence objects
        """
        if not self.model.is_ready:
            raise RuntimeError("EVO2 model not ready")

        logger.info(
            f"Generating {num_sequences} sequences "
            f"(prompt={prompt_length}nt, temp={temperature}, length={target_length}bp)"
        )

        # Build prompt
        prompt = self.prompt_builder.build_prompt(prompt_length)

        results = []
        total_batches = (num_sequences + batch_size - 1) // batch_size

        for batch_idx in range(total_batches):
            batch_start = batch_idx * batch_size
            batch_end = min(batch_start + batch_size, num_sequences)
            current_batch_size = batch_end - batch_start

            logger.info(f"Generating batch {batch_idx + 1}/{total_batches}")

            # Generate batch
            start_time = datetime.now()

            try:
                sequences = self.model.generate_batch(
                    prompts=[prompt] * current_batch_size,
                    length=target_length,
                    temperature=temperature,
                    top_k=50
                )

                generation_time = (datetime.now() - start_time).total_seconds()
                avg_time_per_seq = generation_time / current_batch_size

                # Wrap in GeneratedSequence objects
                for i, seq in enumerate(sequences):
                    seq_id = f"Evo-Φ{batch_start + i + 1:04d}"
                    results.append(
                        GeneratedSequence(
                            sequence=seq,
                            identifier=seq_id,
                            prompt=prompt,
                            temperature=temperature,
                            generation_time=avg_time_per_seq
                        )
                    )

                # Progress callback
                if callback:
                    callback({
                        'stage': 'generation',
                        'progress': batch_end / num_sequences,
                        'sequences_generated': batch_end,
                        'total': num_sequences
                    })

            except Exception as e:
                logger.error(f"Error generating batch {batch_idx}: {e}")
                # Continue with next batch rather than failing entirely
                continue

        logger.info(f"Generated {len(results)}/{num_sequences} sequences successfully")

        return results

    def generate_single(
        self,
        prompt: str,
        length: int = 5386,
        temperature: float = 0.8
    ) -> GeneratedSequence:
        """
        Generate a single phage genome.

        Args:
            prompt: Starting sequence
            length: Target length
            temperature: Sampling temperature

        Returns:
            GeneratedSequence object
        """
        start_time = datetime.now()

        sequence = self.model.generate(
            prompt=prompt,
            length=length,
            temperature=temperature,
            top_k=50
        )

        generation_time = (datetime.now() - start_time).total_seconds()

        return GeneratedSequence(
            sequence=sequence,
            identifier="Evo-Φ-single",
            prompt=prompt,
            temperature=temperature,
            generation_time=generation_time
        )

    def calculate_sequence_score(self, sequence: str) -> float:
        """
        Calculate EVO2 log probability score for a sequence.

        Args:
            sequence: DNA sequence

        Returns:
            Mean log probability score
        """
        return self.model.score_sequence(sequence)
