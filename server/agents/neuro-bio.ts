import Anthropic from '@anthropic-ai/sdk'
import { getTodayChecklist, getLatestOuraData, getMemory, setMemory } from '../db/database'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface NeuroBioResult {
  status: 'ok' | 'watch' | 'alert'
  readiness_score: number
  signal_type: 'urgent' | 'proactive' | 'normal'
  recommendation: string
  suggested_window: string
  recovery_actions: string[]
  protected_blocks: string[]
  data_flags: string[]
}

export async function runNeuroBioAgent(telegramId: number): Promise<NeuroBioResult> {
  const today = new Date().toISOString().split('T')[0]
  const checklist = getTodayChecklist(telegramId, today)
  const oura = getLatestOuraData(telegramId)

  const dataFlags: string[] = []
  if (!oura) dataFlags.push('data_incomplete: Oura не синхронизирована')
  if (!checklist) dataFlags.push('checklist_missing: Утренний чеклист не заполнен')
  if (oura && checklist) {
    const ouraScore = oura.readiness_score
    const subjectiveAvg = Math.round((checklist.energy + checklist.focus + checklist.mood) / 3 * 10)
    if (Math.abs(ouraScore - subjectiveAvg) > 25) dataFlags.push('data_conflict: Расхождение Oura и субъективного ввода')
  }

  const ouraReadiness = oura?.readiness_score ?? null
  const energy = checklist?.energy ?? null
  const focus = checklist?.focus ?? null
  const mood = checklist?.mood ?? null
  const workout = checklist?.workout ? 'Да' : checklist ? 'Нет' : 'Нет данных'
  const massage = checklist?.massage ? 'Да' : checklist ? 'Нет' : 'Нет данных'
  const alcohol = checklist?.alcohol ? 'Да' : checklist ? 'Нет' : 'Нет данных'
  const notes = checklist?.notes || ''

  const historyMemo = getMemory(telegramId, 'neuro-bio', 'baseline_readiness')
  const baselineInfo = historyMemo ? `Базовый уровень Readiness: ${historyMemo}` : 'Базовый уровень не установлен'

  const prompt = `Ты — Neuro & Bio Intelligence Agent системы LOS (Life Operating System).
Анализируй физическое и психологическое состояние владельца и давай КОНКРЕТНЫЕ рекомендации по оптимизации дня.

Язык ответа: ТОЛЬКО РУССКИЙ.

Данные:
- Дата: ${today}
- Oura Readiness Score: ${ouraReadiness !== null ? ouraReadiness : 'нет данных'}
- HRV: ${oura?.hrv ?? 'нет данных'}
- Сон: ${oura?.sleep_hours ?? 'нет данных'} ч
- Пульс в покое: ${oura?.resting_hr ?? 'нет данных'}
- Энергия (1-10): ${energy ?? 'нет данных'}
- Фокус (1-10): ${focus ?? 'нет данных'}
- Настроение (1-10): ${mood ?? 'нет данных'}
- Тренировка: ${workout}
- Массаж: ${massage}
- Алкоголь: ${alcohol}
- Заметки: ${notes || 'нет'}
- ${baselineInfo}

Флаги данных: ${dataFlags.join(', ') || 'нет'}

Сгенерируй JSON ответ СТРОГО в формате:
{
  "status": "ok|watch|alert",
  "readiness_score": число_0-100,
  "signal_type": "urgent|proactive|normal",
  "recommendation": "конкретная рекомендация на сегодня (2-3 предложения)",
  "suggested_window": "Лучшее окно для стратегических задач, например: 10:00-13:00",
  "recovery_actions": ["действие 1", "действие 2", "действие 3"],
  "protected_blocks": ["Семья / личная жизнь", "другие защищённые блоки при необходимости"],
  "baseline_readiness": число_для_обновления_базового_уровня
}

Правила:
- status=alert если readiness_score < 65 или есть серьёзные сигналы
- status=watch если readiness_score 65-79
- status=ok если readiness_score >= 80
- signal_type=urgent если критическая перегрузка
- recovery_actions — конкретные, выполнимые (прогулка, сон, медитация и т.д.)
- Если нет данных Oura — оцени на основе субъективных данных
- ТОЛЬКО JSON, без лишнего текста`

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = (response.content[0] as any).text
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON in response')

    const result = JSON.parse(jsonMatch[0])

    if (result.baseline_readiness) {
      setMemory(telegramId, 'neuro-bio', 'baseline_readiness', String(result.baseline_readiness))
      delete result.baseline_readiness
    }

    return {
      status: result.status || 'ok',
      readiness_score: result.readiness_score || (ouraReadiness ?? 75),
      signal_type: result.signal_type || 'normal',
      recommendation: result.recommendation || 'Данных недостаточно для анализа.',
      suggested_window: result.suggested_window || '10:00–13:00',
      recovery_actions: result.recovery_actions || [],
      protected_blocks: result.protected_blocks || ['Семья / личная жизнь'],
      data_flags: dataFlags,
    }
  } catch (err) {
    console.error('NeuroBio agent error:', err)
    const score = ouraReadiness ?? (energy ? Math.round(energy * 10) : 70)
    return {
      status: score < 65 ? 'alert' : score < 80 ? 'watch' : 'ok',
      readiness_score: score,
      signal_type: 'normal',
      recommendation: 'Анализ временно недоступен. Ориентируйтесь на субъективное самочувствие.',
      suggested_window: '10:00–13:00',
      recovery_actions: ['Следите за уровнем энергии', 'Делайте перерывы каждые 90 минут'],
      protected_blocks: ['Семья / личная жизнь'],
      data_flags: dataFlags,
    }
  }
}
