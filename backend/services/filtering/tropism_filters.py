"""
Tropism Filters

Tier 2 filtering: Host tropism specificity checks.
Ensures spike protein identity to ΦX174 for E. coli C targeting.
"""
import logging
from typing import Dict, Optional

logger = logging.getLogger(__name__)

# Try to import BLAST service
try:
    from ..external.blast_service import BlastService
    BLAST_AVAILABLE = True
except ImportError:
    logger.warning("BLAST service not available, using fallback methods")
    BLAST_AVAILABLE = False


class TropismFilters:
    """Host tropism filters for phage sequences."""

    def __init__(self, use_blast: bool = True):
        self.min_spike_identity = 60.0  # Minimum 60% identity to ΦX174 spike
        self.use_blast = use_blast and BLAST_AVAILABLE

        # Initialize BLAST service if available
        if self.use_blast:
            try:
                self.blast_service = BlastService()
                logger.info("BLAST service initialized for tropism filtering")
            except Exception as e:
                logger.warning(f"Failed to initialize BLAST: {e}, using fallback")
                self.use_blast = False

    def translate_dna(self, dna_sequence: str, frame: int = 0) -> str:
        """
        Translate DNA sequence to protein.

        Args:
            dna_sequence: DNA sequence
            frame: Reading frame (0, 1, or 2)

        Returns:
            Protein sequence
        """
        codon_table = {
            'ATA':'I', 'ATC':'I', 'ATT':'I', 'ATG':'M',
            'ACA':'T', 'ACC':'T', 'ACG':'T', 'ACT':'T',
            'AAC':'N', 'AAT':'N', 'AAA':'K', 'AAG':'K',
            'AGC':'S', 'AGT':'S', 'AGA':'R', 'AGG':'R',
            'CTA':'L', 'CTC':'L', 'CTG':'L', 'CTT':'L',
            'CCA':'P', 'CCC':'P', 'CCG':'P', 'CCT':'P',
            'CAC':'H', 'CAT':'H', 'CAA':'Q', 'CAG':'Q',
            'CGA':'R', 'CGC':'R', 'CGG':'R', 'CGT':'R',
            'GTA':'V', 'GTC':'V', 'GTG':'V', 'GTT':'V',
            'GCA':'A', 'GCC':'A', 'GCG':'A', 'GCT':'A',
            'GAC':'D', 'GAT':'D', 'GAA':'E', 'GAG':'E',
            'GGA':'G', 'GGC':'G', 'GGG':'G', 'GGT':'G',
            'TCA':'S', 'TCC':'S', 'TCG':'S', 'TCT':'S',
            'TTC':'F', 'TTT':'F', 'TTA':'L', 'TTG':'L',
            'TAC':'Y', 'TAT':'Y', 'TAA':'*', 'TAG':'*',
            'TGC':'C', 'TGT':'C', 'TGA':'*', 'TGG':'W',
        }

        protein = ""
        dna = dna_sequence[frame:]

        for i in range(0, len(dna) - 2, 3):
            codon = dna[i:i+3]
            if len(codon) == 3:
                aa = codon_table.get(codon, 'X')
                if aa == '*':
                    break
                protein += aa

        return protein

    def calculate_protein_identity(self, seq1: str, seq2: str) -> float:
        """
        Calculate percentage identity between two protein sequences.

        Args:
            seq1: First protein sequence
            seq2: Second protein sequence

        Returns:
            Percentage identity (0-100)
        """
        if not seq1 or not seq2:
            return 0.0

        # Align using simple global alignment (in production, use BLAST)
        min_len = min(len(seq1), len(seq2))
        matches = sum(1 for i in range(min_len) if seq1[i] == seq2[i])

        return (matches / min_len) * 100.0

    def find_spike_protein(self, sequence: str) -> Optional[Dict[str, any]]:
        """
        Find and extract spike protein gene.

        In ΦX174, the spike protein is Gene G (starts around position 2395).
        For now, we use a simple approach. In production, use custom ORF predictor.

        Args:
            sequence: Phage genome sequence

        Returns:
            Dict with spike protein info or None
        """
        # ΦX174 Gene G (spike protein) reference
        # Position: 2395-2922 (528 bp, 175 aa)
        # This is a simplified approach - real implementation should:
        # 1. Predict all ORFs with custom predictor
        # 2. Annotate with PHROGs/BLAST
        # 3. Identify spike protein by homology

        # For simulation, extract approximate region
        if len(sequence) >= 3000:
            # Assume spike is around 40-50% into genome
            estimated_start = int(len(sequence) * 0.4)
            estimated_end = int(len(sequence) * 0.5)

            spike_dna = sequence[estimated_start:estimated_end]
            spike_protein = self.translate_dna(spike_dna)

            return {
                'start': estimated_start,
                'end': estimated_end,
                'dna_sequence': spike_dna,
                'protein_sequence': spike_protein,
                'length': len(spike_protein)
            }

        return None

    def check_tropism(self, sequence: str, reference_spike: Optional[str] = None) -> Dict[str, any]:
        """
        Check host tropism by spike protein identity.

        Args:
            sequence: Phage genome sequence
            reference_spike: Reference spike protein (ΦX174 Gene G)
                           If None, uses built-in reference

        Returns:
            Dict with tropism check results
        """
        # Find spike protein in generated sequence
        spike_info = self.find_spike_protein(sequence)

        if not spike_info:
            return {
                'passed': False,
                'spike_identity': 0.0,
                'spike_evalue': None,
                'error': 'Could not identify spike protein'
            }

        generated_spike = spike_info['protein_sequence']

        # Use BLAST if available
        if self.use_blast and hasattr(self, 'blast_service'):
            try:
                identity, blast_hit = self.blast_service.find_spike_protein_identity(generated_spike)

                passed = identity >= self.min_spike_identity

                return {
                    'passed': passed,
                    'spike_identity': identity,
                    'spike_evalue': blast_hit.evalue if blast_hit else None,
                    'spike_coverage': blast_hit.coverage if blast_hit else None,
                    'spike_start': spike_info['start'],
                    'spike_end': spike_info['end'],
                    'spike_length': spike_info['length'],
                    'spike_sequence': generated_spike,
                    'method': 'BLAST'
                }
            except Exception as e:
                logger.error(f"BLAST failed, using fallback: {e}")
                # Fall through to fallback method

        # Fallback: simple identity calculation
        reference_spike = reference_spike or (
            "MFQTFISRHNSNFFSDKLVLTSVTPASSAPVLQTPKATSSTLYFDSLTVNAGNGGFLHCIQ"
            "MDTSVNAANQVVSVGADIAFDADPKFFACLVRFESSSVPTTLPTAYDVYPLDGRHDGGYYTVKDCVT"
            "IDVLPRTPGNNVYVGFMVWSNFTATKCRGLVSLNQVIKEIICLQPLK"
        )

        identity = self.calculate_protein_identity(generated_spike, reference_spike)
        passed = identity >= self.min_spike_identity

        return {
            'passed': passed,
            'spike_identity': identity,
            'spike_evalue': None,
            'spike_start': spike_info['start'],
            'spike_end': spike_info['end'],
            'spike_length': spike_info['length'],
            'spike_sequence': generated_spike,
            'method': 'simple'
        }
