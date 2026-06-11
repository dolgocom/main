import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import cron from 'node-cron'
import { initBot, sendMorningDigest } from './bot'
import apiRouter from './routes/api'
import db from './db/database'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// API routes
app.use('/api', apiRouter)

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Start server
app.listen(PORT, 'localhost', () => {
  console.log(`🚀 LOS Server запущен на http://localhost:${PORT}`)
  console.log(`📊 Anthropic API: ${process.env.ANTHROPIC_API_KEY ? '✅' : '❌ не настроен'}`)
  console.log(`💍 Oura API: ${process.env.OURA_ACCESS_TOKEN ? '✅' : '❌ не настроен'}`)
  console.log(`🤖 Telegram Bot: ${process.env.TELEGRAM_BOT_TOKEN ? '⏳ запускаю...' : '❌ не настроен'}`)
})

// Init Telegram Bot
initBot()

// Cron: Morning digest at 07:00 MSK (UTC+3 = 04:00 UTC)
cron.schedule('0 4 * * *', async () => {
  console.log('⏰ Cron: Morning digest trigger (07:00 MSK)')
  const users = db.prepare('SELECT telegram_id FROM users WHERE telegram_id > 0').all() as any[]
  for (const user of users) {
    await sendMorningDigest(user.telegram_id)
  }
}, { timezone: 'UTC' })

// Cron: Evening briefing at 22:00 MSK (UTC+3 = 19:00 UTC)
cron.schedule('0 19 * * *', async () => {
  console.log('🌙 Cron: Evening briefing trigger (22:00 MSK)')
  // Evening briefing — расширение будущих фаз
}, { timezone: 'UTC' })

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err)
})

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason)
})

export default app
