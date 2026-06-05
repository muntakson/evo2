-- Phage Genome Design Extension - Database Schema
-- Adds tables for bacteriophage genome design pipeline

-- Phage Design Projects
CREATE TABLE IF NOT EXISTS phage_projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    template_phage TEXT DEFAULT 'PhiX174',
    target_host TEXT DEFAULT 'E. coli C',
    status TEXT DEFAULT 'created'
        CHECK(status IN ('created', 'fine-tuning', 'ready', 'generating', 'completed', 'failed')),
    base_model TEXT DEFAULT 'evo2_7b',
    fine_tuned_model_path TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_phage_projects_user ON phage_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_phage_projects_status ON phage_projects(status);

-- Generation Jobs
CREATE TABLE IF NOT EXISTS phage_generation_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending'
        CHECK(status IN ('pending', 'running', 'filtering', 'completed', 'failed', 'cancelled')),
    prompt_sequence TEXT NOT NULL,
    prompt_length INTEGER NOT NULL,
    temperature REAL DEFAULT 0.8,
    num_sequences INTEGER DEFAULT 100,

    -- Filter settings
    apply_quality_filter BOOLEAN DEFAULT 1,
    apply_tropism_filter BOOLEAN DEFAULT 1,
    apply_diversity_filter BOOLEAN DEFAULT 1,

    -- Progress tracking
    sequences_generated INTEGER DEFAULT 0,
    sequences_passed_quality INTEGER DEFAULT 0,
    sequences_passed_tropism INTEGER DEFAULT 0,
    sequences_passed_diversity INTEGER DEFAULT 0,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,

    -- Error handling
    error_message TEXT,

    FOREIGN KEY (project_id) REFERENCES phage_projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_phage_jobs_project ON phage_generation_jobs(project_id);
CREATE INDEX IF NOT EXISTS idx_phage_jobs_user ON phage_generation_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_phage_jobs_status ON phage_generation_jobs(status);

-- Generated Sequences
CREATE TABLE IF NOT EXISTS phage_sequences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    generation_job_id INTEGER NOT NULL,
    project_id INTEGER NOT NULL,
    sequence_identifier TEXT NOT NULL,
    sequence TEXT NOT NULL,
    length INTEGER NOT NULL,
    gc_content REAL,

    -- Quality metrics
    passed_quality_filter BOOLEAN DEFAULT 0,
    has_homopolymers BOOLEAN DEFAULT 0,
    max_homopolymer_length INTEGER,
    genomad_virus_score REAL,
    checkv_quality TEXT,

    -- Tropism metrics
    passed_tropism_filter BOOLEAN DEFAULT 0,
    spike_protein_identity REAL,
    spike_protein_sequence TEXT,
    spike_blast_evalue REAL,

    -- Diversity metrics
    passed_diversity_filter BOOLEAN DEFAULT 0,
    avg_amino_acid_identity REAL,
    num_predicted_genes INTEGER,
    genetic_architecture_score REAL,
    shannon_diversity REAL,

    -- Evo2 scoring
    evo2_score REAL,
    evo2_perplexity REAL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (generation_job_id) REFERENCES phage_generation_jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES phage_projects(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_phage_sequences_job ON phage_sequences(generation_job_id);
CREATE INDEX IF NOT EXISTS idx_phage_sequences_project ON phage_sequences(project_id);
CREATE INDEX IF NOT EXISTS idx_phage_sequences_filters ON phage_sequences(
    passed_quality_filter,
    passed_tropism_filter,
    passed_diversity_filter
);

-- Gene Annotations
CREATE TABLE IF NOT EXISTS phage_gene_annotations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sequence_id INTEGER NOT NULL,
    gene_name TEXT,
    gene_number INTEGER,
    start_position INTEGER NOT NULL,
    end_position INTEGER NOT NULL,
    strand TEXT CHECK(strand IN ('+', '-')),
    length INTEGER NOT NULL,
    protein_sequence TEXT,

    -- Functional annotation
    predicted_function TEXT,
    phrogs_hit_id TEXT,
    phrogs_category TEXT,

    -- BLAST/MMseqs2 results
    blast_hit_id TEXT,
    blast_identity REAL,
    blast_coverage REAL,
    blast_evalue REAL,

    -- Overlapping genes (common in phages)
    overlaps_with TEXT,
    is_overlapping BOOLEAN DEFAULT 0,
    overlap_type TEXT,  -- 'complete', 'partial', '5prime', '3prime'

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (sequence_id) REFERENCES phage_sequences(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_gene_annotations_sequence ON phage_gene_annotations(sequence_id);
CREATE INDEX IF NOT EXISTS idx_gene_annotations_function ON phage_gene_annotations(predicted_function);
