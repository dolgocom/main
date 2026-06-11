import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

export interface ChecklistData {
  energy: number
  focus: number
  mood: number
  workout: boolean
  massage: boolean
  alcohol: boolean
  notes: string
  telegramUserId?: number
}

export interface DigestResponse {
  date: string
  readiness: {
    score: number
    status: 'ok' | 'watch' | 'alert'
    recommendation: string
    signal_type: string
    recovery_actions: string[]
  }
  neuro: {
    status: string
    recommendation: string
    suggested_window: string
    protected_blocks: string[]
  }
  esoteric?: {
    quality: string
    reasoning: string
  }
  decision?: {
    priorities: string[]
    recommendation: string
  }
  alerts: Array<{
    type: 'critical' | 'warning' | 'info'
    message: string
  }>
  checklist_submitted: boolean
}

export interface DecisionRequest {
  description: string
  telegramUserId?: number
}

export interface DecisionResponse {
  analysis: string
  lenses: {
    physical: string
    financial: string
    esoteric: string
    reputational: string
  }
  risks: string[]
  opportunities: string[]
  optimal_timing: string
  recommendation: string
}

export interface SettingsData {
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  timezone: string
  telegramUserId?: number
}

export interface OuraSyncResponse {
  synced: boolean
  readiness_score?: number
  hrv?: number
  sleep_hours?: number
  message: string
}

export const apiClient = {
  async submitChecklist(data: ChecklistData): Promise<{ success: boolean; message: string }> {
    const res = await api.post('/checklist', data)
    return res.data
  },

  async getDailyDigest(userId?: number): Promise<DigestResponse> {
    const res = await api.get('/digest', { params: { userId } })
    return res.data
  },

  async analyzeDecision(data: DecisionRequest): Promise<DecisionResponse> {
    const res = await api.post('/decision', data)
    return res.data
  },

  async getSettings(userId?: number): Promise<SettingsData> {
    const res = await api.get('/settings', { params: { userId } })
    return res.data
  },

  async saveSettings(data: SettingsData): Promise<{ success: boolean }> {
    const res = await api.post('/settings', data)
    return res.data
  },

  async syncOura(userId?: number): Promise<OuraSyncResponse> {
    const res = await api.post('/oura/sync', { userId })
    return res.data
  },

  async getHistory(userId?: number): Promise<Array<{ date: string; energy: number; mood: number; focus: number; readiness_score: number }>> {
    const res = await api.get('/history', { params: { userId } })
    return res.data
  },
}
