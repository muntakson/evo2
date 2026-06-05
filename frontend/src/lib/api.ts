import axios, { AxiosInstance } from 'axios'
import type {
  Token,
  User,
  Variant,
  VariantCreate,
  VariantValidation,
  PredictionJob,
  Prediction,
  Comparison,
  ChromosomeInfo,
  GeneInfo,
  ClinVarVariant,
  HealthStatus,
  TutorialPrompt,
  TutorialListItem,
  Project,
  ProjectCreate,
  SavedSequence,
  SavedSequenceListItem,
  SequenceSaveRequest,
} from '@/types'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || ''

class ApiClient {
  private client: AxiosInstance
  private token: string | null = null

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Add auth interceptor
    this.client.interceptors.request.use((config) => {
      if (this.token) {
        config.headers.Authorization = `Bearer ${this.token}`
      }
      return config
    })

    // Add error response interceptor to extract error messages
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        // Extract error message from API response
        if (error.response?.data) {
          const data = error.response.data
          let errorMessage = ''

          // Handle FastAPI error format: { "detail": "..." } or { "detail": { "errors": [...] } }
          if (typeof data.detail === 'string') {
            errorMessage = data.detail
          } else if (data.detail?.errors && Array.isArray(data.detail.errors)) {
            errorMessage = data.detail.errors.join('. ')
          } else if (data.errors && Array.isArray(data.errors)) {
            errorMessage = data.errors.join('. ')
          } else if (data.message) {
            errorMessage = data.message
          } else {
            errorMessage = `Request failed with status code ${error.response.status}`
          }

          // Create a new error with the extracted message
          const apiError = new Error(errorMessage)
          apiError.name = 'ApiError'
          throw apiError
        }

        throw error
      }
    )

    // Load token from storage on init
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('token')
    }
  }

  setToken(token: string | null) {
    this.token = token
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('token', token)
      } else {
        localStorage.removeItem('token')
      }
    }
  }

  getToken(): string | null {
    return this.token
  }

  // Auth endpoints
  async login(username: string, password: string): Promise<Token> {
    const formData = new URLSearchParams()
    formData.append('username', username)
    formData.append('password', password)

    const response = await this.client.post<Token>('/api/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    })
    this.setToken(response.data.access_token)
    return response.data
  }

  async register(username: string, email: string, password: string): Promise<Token> {
    const response = await this.client.post<Token>('/api/auth/register', {
      username, email, password
    })
    this.setToken(response.data.access_token)
    return response.data
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<User>('/api/auth/me')
    return response.data
  }

  logout() {
    this.setToken(null)
  }

  // Variant endpoints
  async createVariant(data: VariantCreate): Promise<Variant> {
    const response = await this.client.post<Variant>('/api/variants', data)
    return response.data
  }

  async getVariant(id: number): Promise<Variant> {
    const response = await this.client.get<Variant>(`/api/variants/${id}`)
    return response.data
  }

  async listVariants(params?: { gene?: string; chromosome?: string; limit?: number }): Promise<Variant[]> {
    const response = await this.client.get<Variant[]>('/api/variants', { params })
    return response.data
  }

  async validateVariant(data: VariantCreate): Promise<VariantValidation> {
    const response = await this.client.post<VariantValidation>('/api/variants/validate', data)
    return response.data
  }

  async deleteVariant(id: number): Promise<void> {
    await this.client.delete(`/api/variants/${id}`)
  }

  // Prediction endpoints
  async submitPrediction(variantId: number, windowSize: number = 8192): Promise<PredictionJob> {
    const response = await this.client.post<PredictionJob>('/api/predict', {
      variant_id: variantId,
      window_size: windowSize
    })
    return response.data
  }

  async getJobStatus(jobId: number): Promise<PredictionJob> {
    const response = await this.client.get<PredictionJob>(`/api/jobs/${jobId}`)
    return response.data
  }

  async listJobs(params?: { status?: string; limit?: number }): Promise<PredictionJob[]> {
    const response = await this.client.get<PredictionJob[]>('/api/jobs', { params })
    return response.data
  }

  async getPrediction(variantId: number): Promise<Prediction> {
    const response = await this.client.get<Prediction>(`/api/predictions/${variantId}`)
    return response.data
  }

  async getComparison(variantId: number): Promise<Comparison> {
    const response = await this.client.get<Comparison>(`/api/compare/${variantId}`)
    return response.data
  }

  // Gene endpoints
  async listChromosomes(): Promise<ChromosomeInfo[]> {
    const response = await this.client.get<ChromosomeInfo[]>('/api/chromosomes')
    return response.data
  }

  async searchGenes(query: string, limit: number = 20): Promise<GeneInfo[]> {
    const response = await this.client.get<GeneInfo[]>('/api/genes/search', {
      params: { q: query, limit }
    })
    return response.data
  }

  async getGene(symbol: string): Promise<GeneInfo> {
    const response = await this.client.get<GeneInfo>(`/api/genes/${symbol}`)
    return response.data
  }

  async getGeneVariants(symbol: string, significance?: string, limit: number = 50): Promise<ClinVarVariant[]> {
    const response = await this.client.get<ClinVarVariant[]>(`/api/genes/${symbol}/variants`, {
      params: { significance, limit }
    })
    return response.data
  }

  async getSequence(chromosome: string, start: number, end: number): Promise<{ sequence: string }> {
    const response = await this.client.get<{ sequence: string }>(`/api/sequence/${chromosome}/${start}/${end}`)
    return response.data
  }

  // Health
  async getHealth(): Promise<HealthStatus> {
    const response = await this.client.get<HealthStatus>('/health')
    return response.data
  }

  // Tutorials
  async listTutorials(category?: string, difficulty?: string): Promise<TutorialListItem[]> {
    const params = new URLSearchParams()
    if (category) params.append('category', category)
    if (difficulty) params.append('difficulty', difficulty)

    const response = await this.client.get<TutorialListItem[]>('/api/tutorials', {
      params: Object.fromEntries(params)
    })
    return response.data
  }

  async getTutorial(tutorialId: number): Promise<TutorialPrompt> {
    const response = await this.client.get<TutorialPrompt>(`/api/tutorials/${tutorialId}`)
    return response.data
  }

  async getTutorialCategories(): Promise<Array<{ category: string; count: number }>> {
    const response = await this.client.get<Array<{ category: string; count: number }>>('/api/tutorials/categories/list')
    return response.data
  }
  // Project endpoints
  async listProjects(): Promise<Project[]> {
    const response = await this.client.get<Project[]>('/api/projects')
    return response.data
  }

  async getProject(id: number): Promise<Project> {
    const response = await this.client.get<Project>(`/api/projects/${id}`)
    return response.data
  }

  async createProject(data: ProjectCreate): Promise<Project> {
    const response = await this.client.post<Project>('/api/projects', data)
    return response.data
  }

  async updateProject(id: number, data: Partial<ProjectCreate>): Promise<Project> {
    const response = await this.client.put<Project>(`/api/projects/${id}`, data)
    return response.data
  }

  async deleteProject(id: number): Promise<void> {
    await this.client.delete(`/api/projects/${id}`)
  }

  // Sequence endpoints
  async listSequences(projectId: number): Promise<SavedSequenceListItem[]> {
    const response = await this.client.get<SavedSequenceListItem[]>('/api/sequences', {
      params: { project_id: projectId }
    })
    return response.data
  }

  async getSavedSequence(id: number): Promise<SavedSequence> {
    const response = await this.client.get<SavedSequence>(`/api/sequences/${id}`)
    return response.data
  }

  async saveSequence(data: SequenceSaveRequest): Promise<SavedSequence> {
    const response = await this.client.post<SavedSequence>('/api/sequences', data)
    return response.data
  }

  async deleteSequence(id: number): Promise<void> {
    await this.client.delete(`/api/sequences/${id}`)
  }
}

export const api = new ApiClient()
export default api
