import { Router, Request, Response } from 'express'
import {
  getOrCreateUser, saveChecklist, getUserSettings, updateUserSettings,
  saveOuraData, getLatestOuraData, getChecklistHistory, saveDecision, getTodayChecklist
} from '../db/database'
import { buildMorningDigest } from '../agents/orchestrator'
import { analyzeDecision } from '../agents/decision-support'
import axios from 'axios'

const router = Router()

const DEFAULT_USER_ID = 0

function getUserId(req: Request): number {
  const id = Number(req.query.userId || req.body?.telegramUserId || DEFAULT_USER_ID)
  if (id && id > 0) getOrCreateUser(id)
  return id
}

// POST /api/checklist
router.post('/checklist', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)
    const { energy, focus, mood, workout, massage, alcohol, notes } = req.body
    const today = new Date().toISOString().split('T')[0]

    saveChecklist({
      telegramId: userId,
      date: today,
      energy: Math.min(10, Math.max(1, Number(energy) || 5)),
      focus: Math.min(10, Math.max(1, Number(focus) || 5)),
      mood: Math.min(10, Math.max(1, Number(mood) || 5)),
      workout: !!workout,
      massage: !!massage,
      alcohol: !!alcohol,
      notes: String(notes || '').slice(0, 1000),
    })

    res.json({ success: true, message: 'Чеклист сохранён' })
  } catch (err) {
    console.error('POST /checklist error:', err)
    res.status(500).json({ success: false, message: 'Ошибка сохранения' })
  }
})

// GET /api/digest
router.get('/digest', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)
    const digest = await buildMorningDigest(userId)
    res.json(digest)
  } catch (err) {
    console.error('GET /digest error:', err)
    res.status(500).json({ error: 'Не удалось собрать дайджест' })
  }
})

// POST /api/decision
router.post('/decision', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)
    const { description } = req.body

    if (!description?.trim()) {
      return res.status(400).json({ error: 'Описание решения обязательно' })
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ error: 'Claude API не настроен. Добавьте ANTHROPIC_API_KEY.' })
    }

    const result = await analyzeDecision(userId, description)
    saveDecision(userId, description, JSON.stringify(result))
    res.json(result)
  } catch (err) {
    console.error('POST /decision error:', err)
    res.status(500).json({ error: 'Ошибка анализа решения' })
  }
})

// GET /api/settings
router.get('/settings', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)
    const settings = userId ? getUserSettings(userId) : null
    res.json({
      name: settings?.name || '',
      birthDate: settings?.birth_date || '',
      birthTime: settings?.birth_time || '',
      birthPlace: settings?.birth_place || '',
      timezone: settings?.timezone || 'Europe/Moscow',
    })
  } catch (err) {
    res.json({ name: '', birthDate: '', birthTime: '', birthPlace: '', timezone: 'Europe/Moscow' })
  }
})

// POST /api/settings
router.post('/settings', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)
    const { name, birthDate, birthTime, birthPlace, timezone } = req.body
    if (userId) {
      updateUserSettings(userId, {
        name, birth_date: birthDate, birth_time: birthTime,
        birth_place: birthPlace, timezone,
      })
    }
    res.json({ success: true })
  } catch (err) {
    console.error('POST /settings error:', err)
    res.status(500).json({ success: false })
  }
})

// POST /api/oura/sync
router.post('/oura/sync', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)
    const token = process.env.OURA_ACCESS_TOKEN

    if (!token) {
      return res.json({
        synced: false,
        message: 'OURA_ACCESS_TOKEN не настроен. Добавьте токен в секреты.',
      })
    }

    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

    const [readinessRes, sleepRes] = await Promise.all([
      axios.get('https://api.ouraring.com/v2/usercollection/daily_readiness', {
        headers: { Authorization: `Bearer ${token}` },
        params: { start_date: yesterday, end_date: today },
      }),
      axios.get('https://api.ouraring.com/v2/usercollection/daily_sleep', {
        headers: { Authorization: `Bearer ${token}` },
        params: { start_date: yesterday, end_date: today },
      }),
    ])

    const readinessData = readinessRes.data.data?.[0]
    const sleepData = sleepRes.data.data?.[0]

    if (!readinessData && !sleepData) {
      return res.json({ synced: false, message: 'Данные Oura за сегодня ещё не готовы' })
    }

    const ouraRecord = {
      telegramId: userId,
      date: readinessData?.day || today,
      readiness_score: readinessData?.score ?? null,
      hrv: readinessData?.contributors?.hrv_balance ?? null,
      sleep_hours: sleepData ? sleepData.total_sleep_duration / 3600 : null,
      resting_hr: readinessData?.contributors?.resting_heart_rate ?? null,
      raw_json: JSON.stringify({ readiness: readinessData, sleep: sleepData }),
    }

    if (userId) saveOuraData(ouraRecord)

    res.json({
      synced: true,
      readiness_score: ouraRecord.readiness_score,
      hrv: ouraRecord.hrv,
      sleep_hours: ouraRecord.sleep_hours ? Math.round(ouraRecord.sleep_hours * 10) / 10 : null,
      message: `Данные Oura синхронизированы. Readiness: ${ouraRecord.readiness_score ?? 'нет данных'}`,
    })
  } catch (err: any) {
    console.error('Oura sync error:', err?.response?.data || err)
    res.json({ synced: false, message: 'Ошибка подключения к Oura API. Проверьте токен.' })
  }
})

// GET /api/history
router.get('/history', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)
    const history = userId ? getChecklistHistory(userId) : []
    res.json(history)
  } catch {
    res.json([])
  }
})

// GET /api/health
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    oura: !!process.env.OURA_ACCESS_TOKEN,
    telegram: !!process.env.TELEGRAM_BOT_TOKEN,
    timestamp: new Date().toISOString(),
  })
})

export default router
