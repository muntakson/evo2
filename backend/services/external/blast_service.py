"""
BLAST Integration Service

Provides protein sequence alignment using BLAST for spike protein identity
and gene annotation.
"""
import logging
import tempfile
import subprocess
from pathlib import Path
from typing import List, Dict, Optional, Tuple
import json

logger = logging.getLogger(__name__)


class BlastHit:
    """Represents a BLAST alignment hit."""

    def __init__(
        self,
        query_id: str,
        subject_id: str,
        percent_identity: float,
        alignment_length: int,
        mismatches: int,
        gap_opens: int,
        query_start: int,
        query_end: int,
        subject_start: int,
        subject_end: int,
        evalue: float,
        bit_score: float
    ):
        self.query_id = query_id
        self.subject_id = subject_id
        self.percent_identity = percent_identity
        self.alignment_length = alignment_length
        self.mismatches = mismatches
        self.gap_opens = gap_opens
        self.query_start = query_start
        self.query_end = query_end
        self.subject_start = subject_start
        self.subject_end = subject_end
        self.evalue = evalue
        self.bit_score = bit_score

    @property
    def coverage(self) -> float:
        """Calculate query coverage."""
        query_length = self.query_end - self.query_start + 1
        return (self.alignment_length / query_length) * 100.0

    def to_dict(self) -> Dict:
        """Convert to dictionary."""
        return {
            'query_id': self.query_id,
            'subject_id': self.subject_id,
            'percent_identity': self.percent_identity,
            'alignment_length': self.alignment_length,
            'coverage': self.coverage,
            'evalue': self.evalue,
            'bit_score': self.bit_score
        }


class BlastService:
    """
    BLAST service for protein sequence alignment.

    Uses blastp (protein-protein BLAST) for spike protein identity
    and gene annotation.
    """

    def __init__(self, blast_path: Optional[str] = None):
        """
        Initialize BLAST service.

        Args:
            blast_path: Path to BLAST executables (default: auto-detect)
        """
        self.blast_path = blast_path
        self.check_blast_availability()

        # Load ΦX174 reference proteins
        self.load_reference_proteins()

    def check_blast_availability(self) -> bool:
        """
        Check if BLAST is installed and available.

        Returns:
            True if BLAST is available, False otherwise
        """
        try:
            cmd = "blastp -version"
            result = subprocess.run(
                cmd,
                shell=True,
                capture_output=True,
                text=True,
                timeout=5
            )

            if result.returncode == 0:
                logger.info(f"BLAST available: {result.stdout.split()[1]}")
                self.blast_available = True
                return True
            else:
                logger.warning("BLAST not found, using fallback methods")
                self.blast_available = False
                return False

        except Exception as e:
            logger.warning(f"BLAST check failed: {e}, using fallback methods")
            self.blast_available = False
            return False

    def load_reference_proteins(self):
        """Load ΦX174 reference proteins."""
        try:
            data_dir = Path(__file__).parent.parent.parent / "data" / "phage"
            proteins_file = data_dir / "phix174_proteins.fasta"

            if proteins_file.exists():
                self.reference_proteins = self.parse_fasta(proteins_file)
                logger.info(f"Loaded {len(self.reference_proteins)} reference proteins")
            else:
                logger.warning("ΦX174 proteins file not found")
                self.reference_proteins = {}

        except Exception as e:
            logger.error(f"Failed to load reference proteins: {e}")
            self.reference_proteins = {}

    def parse_fasta(self, fasta_path: Path) -> Dict[str, str]:
        """
        Parse FASTA file.

        Args:
            fasta_path: Path to FASTA file

        Returns:
            Dict mapping sequence IDs to sequences
        """
        sequences = {}
        current_id = None
        current_seq = []

        with open(fasta_path) as f:
            for line in f:
                line = line.strip()
                if line.startswith('>'):
                    if current_id:
                        sequences[current_id] = ''.join(current_seq)
                    current_id = line[1:].split()[0]
                    current_seq = []
                else:
                    current_seq.append(line)

            if current_id:
                sequences[current_id] = ''.join(current_seq)

        return sequences

    def align_protein(
        self,
        query_protein: str,
        subject_protein: str,
        query_id: str = "query",
        subject_id: str = "subject"
    ) -> Optional[BlastHit]:
        """
        Align two protein sequences using BLAST.

        Args:
            query_protein: Query protein sequence
            subject_protein: Subject protein sequence
            query_id: Query identifier
            subject_id: Subject identifier

        Returns:
            BlastHit object or None if BLAST unavailable
        """
        if not self.blast_available:
            # Fallback to simple identity calculation
            return self.calculate_simple_identity(
                query_protein,
                subject_protein,
                query_id,
                subject_id
            )

        try:
            # Create temporary files
            with tempfile.NamedTemporaryFile(mode='w', suffix='.fasta', delete=False) as query_file:
                query_file.write(f">{query_id}\n{query_protein}\n")
                query_path = query_file.name

            with tempfile.NamedTemporaryFile(mode='w', suffix='.fasta', delete=False) as subject_file:
                subject_file.write(f">{subject_id}\n{subject_protein}\n")
                subject_path = subject_file.name

            # Run BLAST
            cmd = [
                'blastp',
                '-query', query_path,
                '-subject', subject_path,
                '-outfmt', '6',  # Tabular output
                '-evalue', '10'
            ]

            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=30
            )

            # Clean up temp files
            Path(query_path).unlink()
            Path(subject_path).unlink()

            if result.returncode == 0 and result.stdout.strip():
                # Parse BLAST output
                return self.parse_blast_output(result.stdout)[0] if result.stdout.strip() else None

            return None

        except Exception as e:
            logger.error(f"BLAST alignment failed: {e}")
            return None

    def parse_blast_output(self, blast_output: str) -> List[BlastHit]:
        """
        Parse BLAST tabular output.

        Args:
            blast_output: BLAST output in tabular format (outfmt 6)

        Returns:
            List of BlastHit objects
        """
        hits = []

        for line in blast_output.strip().split('\n'):
            if not line:
                continue

            fields = line.split('\t')
            if len(fields) >= 12:
                hit = BlastHit(
                    query_id=fields[0],
                    subject_id=fields[1],
                    percent_identity=float(fields[2]),
                    alignment_length=int(fields[3]),
                    mismatches=int(fields[4]),
                    gap_opens=int(fields[5]),
                    query_start=int(fields[6]),
                    query_end=int(fields[7]),
                    subject_start=int(fields[8]),
                    subject_end=int(fields[9]),
                    evalue=float(fields[10]),
                    bit_score=float(fields[11])
                )
                hits.append(hit)

        return hits

    def calculate_simple_identity(
        self,
        seq1: str,
        seq2: str,
        query_id: str = "query",
        subject_id: str = "subject"
    ) -> BlastHit:
        """
        Calculate simple percent identity without BLAST.

        Fallback method when BLAST is not available.

        Args:
            seq1: First sequence
            seq2: Second sequence
            query_id: Query identifier
            subject_id: Subject identifier

        Returns:
            BlastHit-like object with calculated identity
        """
        min_len = min(len(seq1), len(seq2))
        matches = sum(1 for i in range(min_len) if seq1[i] == seq2[i])
        identity = (matches / min_len) * 100.0 if min_len > 0 else 0.0

        return BlastHit(
            query_id=query_id,
            subject_id=subject_id,
            percent_identity=identity,
            alignment_length=min_len,
            mismatches=min_len - matches,
            gap_opens=0,
            query_start=1,
            query_end=len(seq1),
            subject_start=1,
            subject_end=len(seq2),
            evalue=1e-10 if identity > 50 else 1.0,
            bit_score=matches * 2.0
        )

    def find_spike_protein_identity(
        self,
        spike_protein: str
    ) -> Tuple[float, Optional[BlastHit]]:
        """
        Find spike protein identity to ΦX174 spike (Gene G).

        Args:
            spike_protein: Query spike protein sequence

        Returns:
            Tuple of (percent_identity, BlastHit)
        """
        # Get ΦX174 spike protein (Gene G)
        reference_spike = self.reference_proteins.get('Gene_G')

        if not reference_spike:
            logger.warning("ΦX174 spike protein not found in reference")
            return 0.0, None

        # Align
        hit = self.align_protein(
            query_protein=spike_protein,
            subject_protein=reference_spike,
            query_id="spike",
            subject_id="PhiX174_Gene_G"
        )

        if hit:
            return hit.percent_identity, hit
        else:
            return 0.0, None

    def annotate_protein(
        self,
        protein_sequence: str,
        protein_id: str = "unknown"
    ) -> Optional[Dict]:
        """
        Annotate protein by comparing to ΦX174 reference.

        Args:
            protein_sequence: Protein sequence to annotate
            protein_id: Identifier for the protein

        Returns:
            Dict with annotation results
        """
        best_hit = None
        best_identity = 0.0

        # Compare to all reference proteins
        for ref_id, ref_seq in self.reference_proteins.items():
            hit = self.align_protein(
                query_protein=protein_sequence,
                subject_protein=ref_seq,
                query_id=protein_id,
                subject_id=ref_id
            )

            if hit and hit.percent_identity > best_identity:
                best_identity = hit.percent_identity
                best_hit = hit

        if best_hit:
            return {
                'protein_id': protein_id,
                'best_match': best_hit.subject_id,
                'identity': best_hit.percent_identity,
                'coverage': best_hit.coverage,
                'evalue': best_hit.evalue,
                'annotation': self.get_gene_function(best_hit.subject_id)
            }

        return None

    def get_gene_function(self, gene_id: str) -> str:
        """Get gene function description."""
        functions = {
            'Gene_A': 'DNA replication protein',
            'Gene_B': 'Scaffold protein',
            'Gene_D': 'External scaffolding protein',
            'Gene_J': 'DNA condensation protein',
            'Gene_F': 'Major coat protein',
            'Gene_G': 'Major spike protein',
            'Gene_H': 'Minor spike protein',
            'Gene_H2': 'Minor spike protein',
            'Gene_E': 'Cell lysis protein',
            'Gene_E2': 'Cell lysis protein',
            'Gene_A*': 'Inhibitor of host transcription'
        }
        return functions.get(gene_id, 'Unknown function')
