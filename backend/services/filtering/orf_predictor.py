"""
Custom ORF Predictor for Phage Genomes

Standard tools (Prodigal, GeneMark) fail on phages with overlapping genes.
This implements the custom ORF prediction method from the paper using
pseudo-circularization.
"""
import logging
import json
from typing import List, Dict, Tuple, Optional
from pathlib import Path

logger = logging.getLogger(__name__)


class ORF:
    """Represents an Open Reading Frame."""

    def __init__(
        self,
        start: int,
        end: int,
        strand: str,
        frame: int,
        length: int,
        sequence: str
    ):
        self.start = start
        self.end = end
        self.strand = strand
        self.frame = frame
        self.length = length
        self.sequence = sequence
        self.protein_sequence = None
        self.annotation = None
        self.overlaps_with = []

    def __repr__(self):
        return f"ORF({self.start}-{self.end}, {self.strand}, {self.length}bp)"


class PhageORFPredictor:
    """
    Custom ORF prediction for phage genomes with overlapping genes.

    Method from paper:
    1. Pseudo-circularize genome
    2. Find all possible ORFs
    3. Annotate with homology search
    4. Filter by annotation quality
    """

    def __init__(self):
        self.min_orf_length = 150  # Minimum 50 amino acids
        self.start_codons = ['ATG', 'GTG', 'TTG']
        self.stop_codons = ['TAA', 'TAG', 'TGA']

        # Load ΦX174 reference for validation
        self.load_reference()

        # Genetic code
        self.codon_table = {
            'ATA': 'I', 'ATC': 'I', 'ATT': 'I', 'ATG': 'M',
            'ACA': 'T', 'ACC': 'T', 'ACG': 'T', 'ACT': 'T',
            'AAC': 'N', 'AAT': 'N', 'AAA': 'K', 'AAG': 'K',
            'AGC': 'S', 'AGT': 'S', 'AGA': 'R', 'AGG': 'R',
            'CTA': 'L', 'CTC': 'L', 'CTG': 'L', 'CTT': 'L',
            'CCA': 'P', 'CCC': 'P', 'CCG': 'P', 'CCT': 'P',
            'CAC': 'H', 'CAT': 'H', 'CAA': 'Q', 'CAG': 'Q',
            'CGA': 'R', 'CGC': 'R', 'CGG': 'R', 'CGT': 'R',
            'GTA': 'V', 'GTC': 'V', 'GTG': 'V', 'GTT': 'V',
            'GCA': 'A', 'GCC': 'A', 'GCG': 'A', 'GCT': 'A',
            'GAC': 'D', 'GAT': 'D', 'GAA': 'E', 'GAG': 'E',
            'GGA': 'G', 'GGC': 'G', 'GGG': 'G', 'GGT': 'G',
            'TCA': 'S', 'TCC': 'S', 'TCG': 'S', 'TCT': 'S',
            'TTC': 'F', 'TTT': 'F', 'TTA': 'L', 'TTG': 'L',
            'TAC': 'Y', 'TAT': 'Y', 'TAA': '*', 'TAG': '*',
            'TGC': 'C', 'TGT': 'C', 'TGA': '*', 'TGG': 'W',
        }

    def load_reference(self):
        """Load ΦX174 reference data."""
        try:
            data_dir = Path(__file__).parent.parent.parent / "data" / "phage"
            metadata_file = data_dir / "phix174_metadata.json"

            if metadata_file.exists():
                with open(metadata_file) as f:
                    self.reference = json.load(f)
                logger.info("Loaded ΦX174 reference metadata")
            else:
                logger.warning("ΦX174 reference metadata not found")
                self.reference = None
        except Exception as e:
            logger.error(f"Failed to load reference: {e}")
            self.reference = None

    def pseudo_circularize(self, sequence: str) -> Tuple[str, int]:
        """
        Pseudo-circularize genome by finding the most downstream first stop codon
        and appending sequence up to that position to the end.

        This allows detecting genes that wrap around the circular genome.

        Args:
            sequence: Linear DNA sequence

        Returns:
            Tuple of (pseudo_circular_sequence, extension_length)
        """
        # Find all stop codons in forward strand
        stop_positions = []

        for i in range(0, len(sequence) - 2, 3):
            codon = sequence[i:i+3]
            if codon in self.stop_codons:
                stop_positions.append(i)

        if not stop_positions:
            # No stop codons found, just duplicate a portion
            extension_length = min(3000, len(sequence) // 2)
            return sequence + sequence[:extension_length], extension_length

        # Find the most downstream (last) stop codon in first 1/4 of genome
        first_quarter = len(sequence) // 4
        stops_in_first_quarter = [pos for pos in stop_positions if pos < first_quarter]

        if stops_in_first_quarter:
            extension_point = max(stops_in_first_quarter) + 3
        else:
            # Use first stop codon
            extension_point = stop_positions[0] + 3

        # Append sequence from start to extension point
        pseudo_circular = sequence + sequence[:extension_point]
        extension_length = extension_point

        logger.debug(f"Pseudo-circularized: {len(sequence)}bp -> {len(pseudo_circular)}bp "
                    f"(extension: {extension_length}bp)")

        return pseudo_circular, extension_length

    def translate(self, dna_sequence: str) -> str:
        """Translate DNA to protein sequence."""
        protein = ""
        for i in range(0, len(dna_sequence) - 2, 3):
            codon = dna_sequence[i:i+3]
            if len(codon) == 3:
                aa = self.codon_table.get(codon, 'X')
                if aa == '*':
                    break
                protein += aa
        return protein

    def reverse_complement(self, sequence: str) -> str:
        """Get reverse complement of DNA sequence."""
        complement = {'A': 'T', 'T': 'A', 'C': 'G', 'G': 'C'}
        return ''.join(complement.get(base, 'N') for base in reversed(sequence))

    def find_orfs_in_frame(
        self,
        sequence: str,
        frame: int,
        strand: str,
        original_length: int
    ) -> List[ORF]:
        """
        Find all ORFs in a specific reading frame.

        Args:
            sequence: DNA sequence (possibly pseudo-circularized)
            frame: Reading frame (0, 1, or 2)
            strand: '+' or '-'
            original_length: Original genome length (before pseudo-circularization)

        Returns:
            List of ORF objects
        """
        orfs = []

        # Start from frame offset
        for i in range(frame, len(sequence) - 2, 3):
            codon = sequence[i:i+3]

            if codon in self.start_codons:
                # Found start codon, look for stop
                start = i
                j = i + 3

                while j < len(sequence) - 2:
                    stop_codon = sequence[j:j+3]
                    if stop_codon in self.stop_codons:
                        # Found complete ORF
                        end = j + 3
                        length = end - start

                        if length >= self.min_orf_length:
                            # Check if ORF extends beyond original sequence
                            # (wraps around circular genome)
                            if end > original_length:
                                # Adjust coordinates to wrap around
                                actual_end = end - original_length
                                # Only keep if it doesn't exceed reasonable length
                                if actual_end < original_length / 2:
                                    orf_seq = sequence[start:end]
                                    orfs.append(ORF(
                                        start=start if start < original_length else start - original_length,
                                        end=actual_end,
                                        strand=strand,
                                        frame=frame,
                                        length=length,
                                        sequence=orf_seq
                                    ))
                            else:
                                # Normal ORF within original sequence
                                orf_seq = sequence[start:end]
                                orfs.append(ORF(
                                    start=start,
                                    end=end,
                                    strand=strand,
                                    frame=frame,
                                    length=length,
                                    sequence=orf_seq
                                ))
                        break
                    j += 3

        return orfs

    def find_all_orfs(self, sequence: str) -> List[ORF]:
        """
        Find all ORFs in all reading frames (both strands).

        Args:
            sequence: DNA sequence

        Returns:
            List of all ORFs found
        """
        original_length = len(sequence)

        # Pseudo-circularize
        pseudo_sequence, extension_length = self.pseudo_circularize(sequence)

        all_orfs = []

        # Forward strand (3 frames)
        for frame in range(3):
            orfs = self.find_orfs_in_frame(
                pseudo_sequence,
                frame,
                '+',
                original_length
            )
            all_orfs.extend(orfs)

        # Reverse strand (3 frames)
        rev_comp = self.reverse_complement(sequence)
        rev_pseudo, _ = self.pseudo_circularize(rev_comp)

        for frame in range(3):
            orfs = self.find_orfs_in_frame(
                rev_pseudo,
                frame,
                '-',
                original_length
            )
            # Adjust coordinates to original strand
            for orf in orfs:
                orf.start = original_length - orf.start
                orf.end = original_length - orf.end
                orf.start, orf.end = orf.end, orf.start
            all_orfs.extend(orfs)

        logger.info(f"Found {len(all_orfs)} ORFs in all frames")

        return all_orfs

    def detect_overlaps(self, orfs: List[ORF]) -> None:
        """
        Detect overlapping genes.

        Updates ORF objects with overlap information.
        """
        for i, orf1 in enumerate(orfs):
            for j, orf2 in enumerate(orfs):
                if i >= j:
                    continue

                # Check for overlap (same strand)
                if orf1.strand == orf2.strand:
                    if not (orf1.end <= orf2.start or orf2.end <= orf1.start):
                        # Overlapping
                        orf1.overlaps_with.append(j)
                        orf2.overlaps_with.append(i)

    def filter_orfs_by_quality(self, orfs: List[ORF]) -> List[ORF]:
        """
        Filter ORFs by quality criteria.

        For now, uses simple heuristics. In production, this should
        use BLAST/MMseqs2 against PHROGs database.

        Args:
            orfs: List of all ORFs

        Returns:
            List of high-quality ORFs
        """
        # Sort by length (descending)
        sorted_orfs = sorted(orfs, key=lambda x: x.length, reverse=True)

        # Simple filtering:
        # 1. Keep ORFs >300 bp (100 aa)
        # 2. Remove complete overlaps (keep longer one)
        # 3. Keep top 15 ORFs maximum

        filtered = []

        for orf in sorted_orfs:
            if orf.length < 300:
                continue

            # Check if completely contained within an already selected ORF
            contained = False
            for selected in filtered:
                if (selected.strand == orf.strand and
                    selected.start <= orf.start and
                    selected.end >= orf.end):
                    contained = True
                    break

            if not contained:
                filtered.append(orf)

            if len(filtered) >= 15:
                break

        logger.info(f"Filtered to {len(filtered)} high-quality ORFs")

        return filtered

    def predict_orfs(self, sequence: str) -> List[Dict]:
        """
        Main prediction method.

        Args:
            sequence: DNA sequence

        Returns:
            List of dictionaries with ORF information
        """
        # Find all ORFs
        all_orfs = self.find_all_orfs(sequence)

        # Filter by quality
        filtered_orfs = self.filter_orfs_by_quality(all_orfs)

        # Detect overlaps
        self.detect_overlaps(filtered_orfs)

        # Translate to proteins
        results = []
        for idx, orf in enumerate(filtered_orfs):
            protein = self.translate(orf.sequence)
            orf.protein_sequence = protein

            results.append({
                'gene_number': idx + 1,
                'start': orf.start,
                'end': orf.end,
                'strand': orf.strand,
                'frame': orf.frame,
                'length': orf.length,
                'protein_sequence': protein,
                'protein_length': len(protein),
                'overlaps_with': orf.overlaps_with,
                'is_overlapping': len(orf.overlaps_with) > 0
            })

        return results

    def compare_to_reference(self, orfs: List[Dict]) -> Dict:
        """
        Compare predicted ORFs to ΦX174 reference.

        Returns:
            Dict with comparison statistics
        """
        if not self.reference:
            return {
                'reference_genes': 0,
                'predicted_genes': len(orfs),
                'match_rate': 0.0
            }

        reference_genes = len(self.reference['genes'])
        predicted_genes = len(orfs)

        # Simple comparison
        return {
            'reference_genes': reference_genes,
            'predicted_genes': predicted_genes,
            'match_rate': abs(predicted_genes - reference_genes) / reference_genes,
            'within_range': 10 <= predicted_genes <= 13  # ΦX174 has 11 genes
        }
