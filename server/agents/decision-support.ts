import Anthropic from '@anthropic-ai/sdk'
import { getLatestOuraData, getTodayChecklist, getUserSettings } from '../db/database'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface DecisionResult {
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

export interface PrioritiesResult {
  priorities: string[]
  recommendation: string
}

export async function analyzeDecision(telegramId: number, description: string): Promise<DecisionResult> {
  const today = new Date().toISOString().split('T')[0]
  const oura = getLatestOuraData(telegramId)
  const checklist = getTodayChecklist(telegramId, today)
  const userSettings = getUserSettings(telegramId)

  const physicalContext = oura
    ? `Readiness: ${oura.readiness_score}/100, HRV: ${oura.hrv}, сон: ${oura.sleep_hours}ч`
    : checklist
    ? `Энергия: ${checklist.energy}/10, Фокус: ${checklist.focus}/10, Настроение: ${checklist.mood}/10`
    : 'Физические данные недоступны'

  const hasBirthData = userSettings?.birth_date && userSettings?.birth_place

  const prompt = `Ты — Decision Support Agent системы LOS. Анализируй решение через несколько линз.
Язык: ТОЛЬКО РУССКИЙ. Ты НЕ принимаешь решения — только анализируешь.

Описание решения: "${description}"

Контекст:
- Физическое состояние: ${physicalContext}
- Эзотерические данные: ${hasBirthData ? 'Доступны (дата рождения: ' + userSettings.birth_date + ')' : 'Натальные данные не внесены — только нумерология'}
- Дата анализа: ${today}

Сгенерируй JSON:
{
  "analysis": "Общий анализ решения (3-4 предложения)",
  "lenses": {
    "physical": "Анализ через физическую/биологическую линзу (2-3 предложения)",
    "financial": "Анализ финансовых рисков и возможностей (2-3 предложения)",
    "esoteric": "Эзотерический контекст: нумерология, астрология если данные есть (2-3 предложения)",
    "reputational": "Репутационные риски и возможности (2-3 предложения)"
  },
  "risks": ["Риск 1", "Риск 2", "Риск 3"],
  "opportunities": ["Возможность 1", "Возможность 2", "Возможность 3"],
  "optimal_timing": "Оптимальное время для принятия решения",
  "recommendation": "Итоговая аналитическая рекомендация — НЕ предписание, только анализ (2-3 предложения)"
}

ТОЛЬКО JSON без лишнего текста.`

  const response = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 2048,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = (response.content[0] as any).text
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('No JSON in response')

  return JSON.parse(jsonMatch[0])
}

export async function getDayPriorities(telegramId: number, neuroBioStatus: any): Promise<PrioritiesResult> {
  const today = new Date().toISOString().split('T')[0]
  const dateStr = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

  const prompt = `Ты — Decision Support Agent, формируешь сводку приоритетов дня.
Язык: ТОЛЬКО РУССКИЙ.

Дата: ${dateStr}
Состояние (Neuro & Bio): ${JSON.stringify(neuroBioStatus, null, 2)}

Сгенерируй JSON:
{
  "priorities": [
    "Приоритет 1 — самый важный",
    "Приоритет 2",
    "Приоритет 3"
  ],
  "recommendation": "Общая рекомендация по дню исходя из состояния (1-2 предложения)"
}

Приоритеты должны учитывать текущее физическое состояние.
Если состояние слабое — ставить восстановление в топ.
ТОЛЬКО JSON.`

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = (response.content[0] as any).text
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON')

    return JSON.parse(jsonMatch[0])
  } catch {
    return {
      priorities: [
        'Выполнить стратегические задачи в пик продуктивности',
        'Провести плановые встречи',
        'Оставить время для восстановления',
      ],
      recommendation: 'Придерживайтесь намеченного плана.',
    }
  }
}
