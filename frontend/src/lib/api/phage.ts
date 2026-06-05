/**
 * API client for Phage Genome Design endpoints
 */

export interface PhageProject {
  id: number
  user_id: number
  name: string
  description?: string
  template_phage: string
  target_host: string
  status: string
  base_model: string
  fine_tuned_model_path?: string
  created_at: string
  updated_at: string
}

export interface PhageProjectCreate {
  name: string
  description?: string
  template_phage?: string
  target_host?: string
  base_model?: string
}

export interface GenerationConstraints {
  apply_quality_filter: boolean
  apply_tropism_filter: boolean
  apply_diversity_filter: boolean
}

export interface GenerationJobCreate {
  prompt_sequence: string
  temperature?: number
  num_sequences?: number
  constraints?: GenerationConstraints
}

export interface GenerationJob {
  id: number
  project_id: number
  user_id: number
  status: string
  prompt_sequence: string
  prompt_length: number
  temperature: number
  num_sequences: number
  apply_quality_filter: boolean
  apply_tropism_filter: boolean
  apply_diversity_filter: boolean
  sequences_generated: number
  sequences_passed_quality: number
  sequences_passed_tropism: number
  sequences_passed_diversity: number
  created_at: string
  started_at?: string
  completed_at?: string
  error_message?: string
}

export interface PhageSequence {
  id: number
  generation_job_id: number
  project_id: number
  sequence_identifier: string
  sequence: string
  length: number
  gc_content: number
  passed_quality_filter: boolean
  has_homopolymers: boolean
  max_homopolymer_length?: number
  genomad_virus_score?: number
  checkv_quality?: string
  passed_tropism_filter: boolean
  spike_protein_identity?: number
  spike_blast_evalue?: number
  passed_diversity_filter: boolean
  avg_amino_acid_identity?: number
  num_predicted_genes?: number
  genetic_architecture_score?: number
  shannon_diversity?: number
  evo2_score?: number
  evo2_perplexity?: number
  created_at: string
}

export interface PhageSequenceSummary {
  id: number
  sequence_identifier: string
  length: number
  gc_content: number
  passed_quality_filter: boolean
  passed_tropism_filter: boolean
  passed_diversity_filter: boolean
  num_predicted_genes?: number
  spike_protein_identity?: number
  avg_amino_acid_identity?: number
}

// API Client
const API_BASE = '/api/phage'

export const phageApi = {
  // Projects
  async createProject(data: PhageProjectCreate): Promise<PhageProject> {
    const response = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!response.ok) throw new Error('Failed to create project')
    return response.json()
  },

  async listProjects(): Promise<PhageProject[]> {
    const response = await fetch(`${API_BASE}/projects`)
    if (!response.ok) throw new Error('Failed to list projects')
    return response.json()
  },

  async getProject(projectId: number): Promise<PhageProject> {
    const response = await fetch(`${API_BASE}/projects/${projectId}`)
    if (!response.ok) throw new Error('Failed to get project')
    return response.json()
  },

  async deleteProject(projectId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/projects/${projectId}`, {
      method: 'DELETE',
    })
    if (!response.ok) throw new Error('Failed to delete project')
  },

  // Generation
  async submitGeneration(
    projectId: number,
    data: GenerationJobCreate
  ): Promise<{ job_id: number; status: string; message: string }> {
    const response = await fetch(`${API_BASE}/projects/${projectId}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!response.ok) throw new Error('Failed to submit generation job')
    return response.json()
  },

  async getGenerationJob(jobId: number): Promise<GenerationJob> {
    const response = await fetch(`${API_BASE}/generation/${jobId}`)
    if (!response.ok) throw new Error('Failed to get generation job')
    return response.json()
  },

  async listJobSequences(
    jobId: number,
    filterPassed?: boolean
  ): Promise<PhageSequenceSummary[]> {
    const url = new URL(`${window.location.origin}${API_BASE}/generation/${jobId}/sequences`)
    if (filterPassed !== undefined) {
      url.searchParams.set('filter_passed', filterPassed.toString())
    }
    const response = await fetch(url.toString())
    if (!response.ok) throw new Error('Failed to list sequences')
    return response.json()
  },

  // Sequences
  async getSequence(sequenceId: number): Promise<PhageSequence> {
    const response = await fetch(`${API_BASE}/sequences/${sequenceId}`)
    if (!response.ok) throw new Error('Failed to get sequence')
    return response.json()
  },

  async exportFasta(sequenceId: number): Promise<Blob> {
    const response = await fetch(`${API_BASE}/sequences/${sequenceId}/export/fasta`)
    if (!response.ok) throw new Error('Failed to export FASTA')
    return response.blob()
  },

  // Polling helper
  async pollJobUntilComplete(
    jobId: number,
    onProgress?: (job: GenerationJob) => void,
    pollInterval: number = 2000
  ): Promise<GenerationJob> {
    return new Promise((resolve, reject) => {
      const poll = async () => {
        try {
          const job = await this.getGenerationJob(jobId)

          if (onProgress) {
            onProgress(job)
          }

          if (job.status === 'completed') {
            resolve(job)
          } else if (job.status === 'failed') {
            reject(new Error(job.error_message || 'Generation failed'))
          } else {
            setTimeout(poll, pollInterval)
          }
        } catch (error) {
          reject(error)
        }
      }

      poll()
    })
  },
}
