-- EVO2 Variant Effect Prediction Portal - Database Schema

-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    is_admin BOOLEAN DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- Genes table (cached gene information)
CREATE TABLE IF NOT EXISTS genes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol TEXT NOT NULL,
    name TEXT,
    chromosome TEXT NOT NULL,
    start_position INTEGER NOT NULL,
    end_position INTEGER NOT NULL,
    strand TEXT CHECK(strand IN ('+', '-')),
    assembly TEXT DEFAULT 'hg38',
    ncbi_gene_id TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(symbol, assembly)
);
CREATE INDEX IF NOT EXISTS idx_genes_symbol ON genes(symbol);
CREATE INDEX IF NOT EXISTS idx_genes_chromosome ON genes(chromosome);

-- Variants table (submitted variants)
CREATE TABLE IF NOT EXISTS variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    chromosome TEXT NOT NULL,
    position INTEGER NOT NULL,
    ref_allele TEXT NOT NULL,
    alt_allele TEXT NOT NULL,
    gene_symbol TEXT,
    hgvs_notation TEXT,
    rs_id TEXT,
    assembly TEXT DEFAULT 'hg38',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_variants_position ON variants(chromosome, position);
CREATE INDEX IF NOT EXISTS idx_variants_gene ON variants(gene_symbol);

-- ClinVar data cache
CREATE TABLE IF NOT EXISTS clinvar_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variant_id INTEGER NOT NULL,
    clinvar_id TEXT,
    clinvar_accession TEXT,
    clinical_significance TEXT,
    review_status TEXT,
    condition_name TEXT,
    submitter_count INTEGER,
    last_evaluated TEXT,
    fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (variant_id) REFERENCES variants(id)
);
CREATE INDEX IF NOT EXISTS idx_clinvar_variant ON clinvar_cache(variant_id);

-- Prediction jobs queue
CREATE TABLE IF NOT EXISTS prediction_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    variant_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
    priority INTEGER DEFAULT 0,
    window_size INTEGER DEFAULT 8192,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (variant_id) REFERENCES variants(id)
);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON prediction_jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON prediction_jobs(created_at);

-- Prediction results
CREATE TABLE IF NOT EXISTS predictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    variant_id INTEGER NOT NULL,
    ref_score REAL NOT NULL,
    var_score REAL NOT NULL,
    delta_score REAL NOT NULL,
    pathogenicity_prediction TEXT
        CHECK(pathogenicity_prediction IN ('pathogenic', 'benign', 'uncertain')),
    confidence_score REAL,
    confidence_level TEXT
        CHECK(confidence_level IN ('high', 'medium', 'low')),
    window_sequence TEXT,
    window_start INTEGER,
    window_end INTEGER,
    processing_time_ms INTEGER,
    model_version TEXT DEFAULT 'evo2_7b',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES prediction_jobs(id),
    FOREIGN KEY (variant_id) REFERENCES variants(id)
);
CREATE INDEX IF NOT EXISTS idx_predictions_variant ON predictions(variant_id);
CREATE INDEX IF NOT EXISTS idx_predictions_job ON predictions(job_id);

-- Sequence cache (to avoid repeated UCSC API calls)
CREATE TABLE IF NOT EXISTS sequence_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chromosome TEXT NOT NULL,
    start_position INTEGER NOT NULL,
    end_position INTEGER NOT NULL,
    assembly TEXT DEFAULT 'hg38',
    sequence TEXT NOT NULL,
    fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(chromosome, start_position, end_position, assembly)
);
CREATE INDEX IF NOT EXISTS idx_seqcache_coords ON sequence_cache(chromosome, start_position, end_position);

-- Tutorial prompts for student examples
CREATE TABLE IF NOT EXISTS prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    detailed_description TEXT,  -- Comprehensive markdown description for educational context
    detailed_description_ko TEXT,  -- Korean version of comprehensive description
    category TEXT NOT NULL CHECK(category IN ('variant_scoring', 'sequence_generation', 'annotation', 'design')),
    prompt_type TEXT NOT NULL CHECK(prompt_type IN ('score_variant', 'generate_sequence')),
    prompt_sequence TEXT NOT NULL,
    prompt_params TEXT,  -- JSON string with additional parameters
    expected_output TEXT,  -- Educational description of what students should expect
    difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK(difficulty IN ('beginner', 'intermediate', 'advanced')),
    learning_objectives TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_prompts_category ON prompts(category);
CREATE INDEX IF NOT EXISTS idx_prompts_order ON prompts(display_order);

-- Projects table for organizing saved sequences
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);

-- Saved sequences within projects
CREATE TABLE IF NOT EXISTS saved_sequences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    sequence TEXT NOT NULL,
    length INTEGER NOT NULL,
    gc_content REAL NOT NULL,
    prompt TEXT,
    temperature REAL,
    top_k INTEGER,
    generation_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_saved_sequences_project ON saved_sequences(project_id);
CREATE INDEX IF NOT EXISTS idx_saved_sequences_user ON saved_sequences(user_id);

-- Insert default users (password: q1)
INSERT OR IGNORE INTO users (username, email, password_hash, is_admin)
VALUES ('admin', 'admin@localhost', '$2b$12$HbgDRPo1yt.NGixnmEaUnOf5mV14wHtyVwY0PumetFAOcnJagpU06', 1);
INSERT OR IGNORE INTO users (username, email, password_hash, is_admin)
VALUES ('bob', 'bob@localhost', '$2b$12$HbgDRPo1yt.NGixnmEaUnOf5mV14wHtyVwY0PumetFAOcnJagpU06', 0);
