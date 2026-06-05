// API Types for EVO2 Portal

export interface User {
  id: number
  username: string
  email: string
  is_admin: boolean
  created_at: string
}

export interface Token {
  access_token: string
  token_type: string
}

export interface Variant {
  id: number
  chromosome: string
  position: number
  ref_allele: string
  alt_allele: string
  assembly: string
  gene_symbol?: string
  hgvs_notation?: string
  rs_id?: string
  notation: string
  created_at: string
}

export interface VariantCreate {
  chromosome: string
  position: number
  ref_allele: string
  alt_allele: string
  assembly?: string
  gene_symbol?: string
}

export interface VariantValidation {
  valid: boolean
  errors: string[]
  reference_verified?: boolean
  actual_reference?: string
}

export interface PredictionJob {
  id: number
  variant_id: number
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  created_at: string
  started_at?: string
  completed_at?: string
  error_message?: string
}

export interface Prediction {
  id: number
  variant_id: number
  job_id: number
  ref_score: number
  var_score: number
  delta_score: number
  pathogenicity_prediction: 'pathogenic' | 'benign' | 'uncertain'
  confidence_score: number
  confidence_level: 'high' | 'medium' | 'low'
  processing_time_ms?: number
  model_version: string
  created_at: string
}

export interface Comparison {
  variant_id: number
  evo2_prediction: string
  evo2_confidence: number
  evo2_confidence_level: string
  clinvar_significance?: string
  clinvar_normalized?: string
  agreement?: boolean
  comparison_note?: string
}

export interface ChromosomeInfo {
  name: string
  size: number
  display_name: string
}

export interface GeneInfo {
  symbol: string
  name?: string
  chromosome: string
  start_position: number
  end_position: number
  strand?: string
}

export interface ClinVarVariant {
  clinvar_id: string
  title?: string
  clinical_significance?: string
  gene_symbol?: string
  variant_type?: string
  protein_change?: string
}

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy'
  database: {
    status: string
    users?: number
    variants?: number
    predictions?: number
    pending_jobs?: number
  }
  model: {
    ready: boolean
    mock_mode: boolean
    memory: Record<string, number>
  }
  version: string
}

export interface TutorialPrompt {
  id: number
  title: string
  description: string
  detailed_description?: string
  detailed_description_ko?: string
  category: 'variant_scoring' | 'sequence_generation' | 'annotation' | 'design'
  prompt_type: 'score_variant' | 'generate_sequence'
  prompt_sequence: string
  prompt_params: Record<string, unknown>
  expected_output: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  learning_objectives: string
  display_order: number
  created_at: string
}

export interface TutorialListItem {
  id: number
  title: string
  category: string
  difficulty: string
  display_order: number
}

export interface SequenceGenerationResult {
  sequence: string
  length: number
  gc_content: number
  generation_time_ms: number
  parameters: {
    prompt: string
    length: number
    temperature: number
    top_k: number
  }
}

export interface Project {
  id: number
  user_id: number
  name: string
  description: string
  sequence_count: number
  created_at: string
  updated_at: string
}

export interface ProjectCreate {
  name: string
  description?: string
}

export interface SavedSequence {
  id: number
  project_id: number
  user_id: number
  name: string
  sequence: string
  length: number
  gc_content: number
  prompt: string | null
  temperature: number | null
  top_k: number | null
  generation_time_ms: number | null
  created_at: string
}

export interface SavedSequenceListItem {
  id: number
  project_id: number
  name: string
  length: number
  gc_content: number
  prompt: string | null
  temperature: number | null
  created_at: string
}

export interface SequenceSaveRequest {
  project_id: number
  name: string
  sequence: string
  length: number
  gc_content: number
  prompt?: string
  temperature?: number
  top_k?: number
  generation_time_ms?: number
}
