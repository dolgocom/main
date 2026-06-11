import { runNeuroBioAgent, NeuroBioResult } from './neuro-bio'
import { getDayPriorities } from './decision-support'
import { getTodayChecklist, saveDigest } from '../db/database'

export interface MorningDigest {
  date: string
  readiness: {
    score: number
    status: string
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
  alerts: Array<{ type: 'critical' | 'warning' | 'info'; message: string }>
  checklist_submitted: boolean
}

export async function buildMorningDigest(telegramId: number): Promise<MorningDigest> {
  const today = new Date().toISOString().split('T')[0]
  const checklist = getTodayChecklist(telegramId, today)

  const alerts: Array<{ type: 'critical' | 'warning' | 'info'; message: string }> = []

  // Step 1: Neuro & Bio Agent
  let neuroBio: NeuroBioResult
  try {
    neuroBio = await runNeuroBioAgent(telegramId)
  } catch (err) {
    console.error('Orchestrator: NeuroBio failed', err)
    neuroBio = {
      status: 'ok',
      readiness_score: 75,
      signal_type: 'normal',
      recommendation: 'Анализ состояния недоступен.',
      suggested_window: '10:00–13:00',
      recovery_actions: [],
      protected_blocks: ['Семья / личная жизнь'],
      data_flags: ['agent_error'],
    }
  }

  // Add alerts from neuro-bio
  if (neuroBio.status === 'alert') {
    alerts.push({ type: 'critical', message: `⚡ Высокая нагрузка: ${neuroBio.recommendation.split('.')[0]}` })
  } else if (neuroBio.status === 'watch') {
    alerts.push({ type: 'warning', message: `👀 Внимание к состоянию: следите за уровнем энергии` })
  }

  if (neuroBio.data_flags.includes('data_conflict: Расхождение Oura и субъективного ввода')) {
    alerts.push({ type: 'warning', message: '🔄 Расхождение данных Oura и самооценки — приоритет субъективным данным' })
  }

  // Step 2: Decision priorities
  let decision: { priorities: string[]; recommendation: string } | undefined
  try {
    decision = await getDayPriorities(telegramId, neuroBio)
  } catch (err) {
    console.error('Orchestrator: Decision priorities failed', err)
  }

  // Esoteric — placeholder (расширение Фазы 3)
  const esoteric = undefined

  const digest: MorningDigest = {
    date: today,
    readiness: {
      score: neuroBio.readiness_score,
      status: neuroBio.status,
      recommendation: neuroBio.recommendation,
      signal_type: neuroBio.signal_type,
      recovery_actions: neuroBio.recovery_actions,
    },
    neuro: {
      status: neuroBio.status,
      recommendation: neuroBio.recommendation,
      suggested_window: neuroBio.suggested_window,
      protected_blocks: neuroBio.protected_blocks,
    },
    esoteric,
    decision,
    alerts,
    checklist_submitted: !!checklist,
  }

  // Save digest to history
  try {
    saveDigest(telegramId, 'morning', JSON.stringify(digest))
  } catch (err) {
    console.error('Failed to save digest:', err)
  }

  return digest
}
