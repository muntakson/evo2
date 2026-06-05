"""
Prompt Builder for Phage Genome Generation

Builds consensus sequences from ΦX174 for prompting EVO2.
"""
import logging

logger = logging.getLogger(__name__)

# ΦX174 reference genome (NC_001422.1)
# First 100 bases for prompt generation
PHIX174_START = "GAGTTTTATCGCTTCCATGACGCAGAAGTTAACACTTTCGGATATTTCTGATGAGTCGAAAAATTATCTTGATAAAGCAGGAATTACTACTGCTTGTTTA"


class PromptBuilder:
    """Builds prompts for phage genome generation."""

    def __init__(self, template: str = "PhiX174"):
        """
        Initialize prompt builder.

        Args:
            template: Template phage name (default: PhiX174)
        """
        self.template = template

    def build_prompt(self, length: int = 6) -> str:
        """
        Build a prompt sequence from ΦX174 consensus.

        From the paper: 4-9 nucleotide prompts are optimal.
        Longer prompts (11+) lead to exact ΦX174 recall.

        Args:
            length: Prompt length in nucleotides (4-9 recommended)

        Returns:
            Prompt sequence (e.g., "GAGTTT" for length=6)
        """
        if length < 1 or length > 20:
            logger.warning(f"Prompt length {length} outside recommended range 4-9")

        prompt = PHIX174_START[:length]
        logger.info(f"Built prompt: {prompt} ({length} nt)")

        return prompt

    def build_custom_prompt(self, sequence: str) -> str:
        """
        Build a prompt from a custom sequence.

        Args:
            sequence: Custom DNA sequence

        Returns:
            Validated DNA sequence
        """
        # Validate DNA sequence
        sequence = sequence.upper().strip()
        valid_bases = set('ACGT')

        if not all(base in valid_bases for base in sequence):
            raise ValueError(f"Invalid DNA sequence: {sequence}")

        return sequence

    def get_consensus_info(self) -> dict:
        """
        Get information about the template phage.

        Returns:
            Dict with template information
        """
        if self.template == "PhiX174":
            return {
                'name': 'ΦX174',
                'accession': 'NC_001422.1',
                'length': 5386,
                'gc_content': 44.8,
                'num_genes': 11,
                'host': 'E. coli C',
                'family': 'Microviridae',
                'consensus_start': PHIX174_START[:50]
            }
        else:
            return {
                'name': self.template,
                'note': 'Custom template (not yet implemented)'
            }
