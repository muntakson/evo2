"""
Pydantic schemas for Phage Genome Design API
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, validator


# Project Schemas
class PhageProjectCreate(BaseModel):
    """Schema for creating a new phage design project."""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    template_phage: str = Field(default="PhiX174")
    target_host: str = Field(default="E. coli C")
    base_model: str = Field(default="evo2_7b")


class PhageProjectUpdate(BaseModel):
    """Schema for updating a phage project."""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[str] = None

    @validator('status')
    def validate_status(cls, v):
        if v is not None:
            allowed = ['created', 'fine-tuning', 'ready', 'generating', 'completed', 'failed']
            if v not in allowed:
                raise ValueError(f"Status must be one of {allowed}")
        return v


class PhageProject(BaseModel):
    """Schema for phage project response."""
    id: int
    user_id: int
    name: str
    description: Optional[str]
    template_phage: str
    target_host: str
    status: str
    base_model: str
    fine_tuned_model_path: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Generation Job Schemas
class GenerationConstraints(BaseModel):
    """Filtering constraints for generation."""
    apply_quality_filter: bool = True
    apply_tropism_filter: bool = True
    apply_diversity_filter: bool = True


class GenerationJobCreate(BaseModel):
    """Schema for creating a generation job."""
    prompt_sequence: str = Field(..., min_length=4, max_length=20)
    temperature: float = Field(default=0.8, ge=0.5, le=1.0)
    num_sequences: int = Field(default=100, ge=1, le=1000)
    constraints: GenerationConstraints = Field(default_factory=GenerationConstraints)

    @validator('prompt_sequence')
    def validate_dna_sequence(cls, v):
        """Ensure prompt is valid DNA."""
        v = v.upper()
        if not all(base in 'ACGT' for base in v):
            raise ValueError("Prompt must contain only A, C, G, T nucleotides")
        return v


class GenerationJob(BaseModel):
    """Schema for generation job response."""
    id: int
    project_id: int
    user_id: int
    status: str
    prompt_sequence: str
    prompt_length: int
    temperature: float
    num_sequences: int
    apply_quality_filter: bool
    apply_tropism_filter: bool
    apply_diversity_filter: bool
    sequences_generated: int
    sequences_passed_quality: int
    sequences_passed_tropism: int
    sequences_passed_diversity: int
    created_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    error_message: Optional[str]

    class Config:
        from_attributes = True


class GenerationJobStatus(BaseModel):
    """Schema for job status updates."""
    status: str
    progress: float = Field(ge=0.0, le=1.0)
    sequences_generated: int
    sequences_passed_quality: int
    sequences_passed_tropism: int
    sequences_passed_diversity: int
    message: Optional[str] = None


# Sequence Schemas
class PhageSequenceBase(BaseModel):
    """Base schema for phage sequence."""
    sequence_identifier: str
    sequence: str
    length: int
    gc_content: float


class PhageSequenceMetrics(BaseModel):
    """Metrics for a phage sequence."""
    # Quality metrics
    passed_quality_filter: bool
    has_homopolymers: bool
    max_homopolymer_length: Optional[int]
    genomad_virus_score: Optional[float]
    checkv_quality: Optional[str]

    # Tropism metrics
    passed_tropism_filter: bool
    spike_protein_identity: Optional[float]
    spike_blast_evalue: Optional[float]

    # Diversity metrics
    passed_diversity_filter: bool
    avg_amino_acid_identity: Optional[float]
    num_predicted_genes: Optional[int]
    genetic_architecture_score: Optional[float]
    shannon_diversity: Optional[float]

    # Evo2 scoring
    evo2_score: Optional[float]
    evo2_perplexity: Optional[float]


class PhageSequence(PhageSequenceBase):
    """Full phage sequence schema."""
    id: int
    generation_job_id: int
    project_id: int
    created_at: datetime

    # Include all metrics
    passed_quality_filter: bool
    has_homopolymers: bool
    max_homopolymer_length: Optional[int]
    genomad_virus_score: Optional[float]
    checkv_quality: Optional[str]
    passed_tropism_filter: bool
    spike_protein_identity: Optional[float]
    spike_blast_evalue: Optional[float]
    passed_diversity_filter: bool
    avg_amino_acid_identity: Optional[float]
    num_predicted_genes: Optional[int]
    genetic_architecture_score: Optional[float]
    shannon_diversity: Optional[float]
    evo2_score: Optional[float]
    evo2_perplexity: Optional[float]

    class Config:
        from_attributes = True


class PhageSequenceSummary(BaseModel):
    """Summary schema for listing sequences."""
    id: int
    sequence_identifier: str
    length: int
    gc_content: float
    passed_quality_filter: bool
    passed_tropism_filter: bool
    passed_diversity_filter: bool
    num_predicted_genes: Optional[int]
    spike_protein_identity: Optional[float]
    avg_amino_acid_identity: Optional[float]

    class Config:
        from_attributes = True


# Gene Annotation Schemas
class GeneAnnotation(BaseModel):
    """Schema for gene annotation."""
    id: int
    sequence_id: int
    gene_name: Optional[str]
    gene_number: Optional[int]
    start_position: int
    end_position: int
    strand: str
    length: int
    protein_sequence: Optional[str]
    predicted_function: Optional[str]
    phrogs_hit_id: Optional[str]
    phrogs_category: Optional[str]
    blast_hit_id: Optional[str]
    blast_identity: Optional[float]
    blast_coverage: Optional[float]
    blast_evalue: Optional[float]
    overlaps_with: Optional[str]
    is_overlapping: bool
    overlap_type: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# Export Schemas
class ExportFormat(BaseModel):
    """Export format options."""
    format: str = Field(..., pattern="^(fasta|genbank|gff|json)$")
    include_annotations: bool = True
    include_metrics: bool = True


class BatchExportRequest(BaseModel):
    """Request to export multiple sequences."""
    sequence_ids: List[int] = Field(..., min_items=1, max_items=100)
    format: str = Field(..., pattern="^(fasta|genbank|gff|json|zip)$")
    include_annotations: bool = True


# Filter Statistics
class FilterStatistics(BaseModel):
    """Statistics from filtering pipeline."""
    total_generated: int
    passed_quality: int
    passed_tropism: int
    passed_diversity: int
    retention_quality: float
    retention_tropism: float
    retention_diversity: float
    mean_gc_content: Optional[float]
    mean_length: Optional[float]
    mean_predicted_genes: Optional[float]
