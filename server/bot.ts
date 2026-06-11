import TelegramBot from 'node-telegram-bot-api'
import { getOrCreateUser, getTodayChecklist, saveChecklist } from './db/database'
import { buildMorningDigest } from './agents/orchestrator'

let bot: TelegramBot | null = null

export function initBot(): TelegramBot | null {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) {
    console.warn('⚠️  TELEGRAM_BOT_TOKEN не задан — бот не запущен')
    return null
  }

  try {
    bot = new TelegramBot(token, { polling: true })
    console.log('🤖 Telegram бот запущен (polling)')

    bot.onText(/\/start/, async (msg) => {
      const chatId = msg.chat.id
      const userId = msg.from?.id
      if (userId) getOrCreateUser(userId)

      const miniAppUrl = process.env.MINI_APP_URL || `https://${process.env.REPLIT_DEV_DOMAIN || 'localhost:5000'}`

      await bot!.sendMessage(chatId,
        `👋 *LOS — Life Operating System*\n\nДобро пожаловать! Я ваш персональный AI-оркестратор.\n\n` +
        `Что я умею:\n🌅 Утренний дайджест в 07:00\n🌙 Вечерний брифинг в 22:00\n📋 Утренний чеклист\n🧠 Анализ решений\n\n` +
        `Откройте Mini App для полного интерфейса:`,
        {
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [[
              { text: '🚀 Открыть LOS', web_app: { url: miniAppUrl } },
            ]],
          },
        }
      )
    })

    bot.onText(/\/digest/, async (msg) => {
      const chatId = msg.chat.id
      const userId = msg.from?.id || 0
      await bot!.sendMessage(chatId, '🔄 Собираю дайджест…')
      try {
        const digest = await buildMorningDigest(userId)
        const text = formatDigestMessage(digest)
        await bot!.sendMessage(chatId, text, {
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [[
              { text: '📊 Открыть в Mini App', web_app: { url: process.env.MINI_APP_URL || `https://${process.env.REPLIT_DEV_DOMAIN || 'localhost:5000'}` } },
            ]],
          },
        })
      } catch (err) {
        await bot!.sendMessage(chatId, '❌ Не удалось собрать дайджест. Попробуйте позже.')
      }
    })

    bot.onText(/\/checklist/, async (msg) => {
      const chatId = msg.chat.id
      const miniAppUrl = process.env.MINI_APP_URL || `https://${process.env.REPLIT_DEV_DOMAIN || 'localhost:5000'}`
      await bot!.sendMessage(chatId, '📋 Заполните утренний чеклист:', {
        reply_markup: {
          inline_keyboard: [[
            { text: '✅ Открыть чеклист', web_app: { url: `${miniAppUrl}/checklist` } },
          ]],
        },
      })
    })

    bot.onText(/\/help/, async (msg) => {
      await bot!.sendMessage(msg.chat.id,
        `📚 *Команды LOS:*\n\n` +
        `/start — Запустить бот\n` +
        `/digest — Утренний дайджест\n` +
        `/checklist — Утренний чеклист\n` +
        `/help — Справка`,
        { parse_mode: 'Markdown' }
      )
    })

    bot.on('polling_error', (err) => {
      console.error('Bot polling error:', err.message)
    })

    return bot
  } catch (err) {
    console.error('Failed to init bot:', err)
    return null
  }
}

export function getBot(): TelegramBot | null {
  return bot
}

export async function sendMorningDigest(telegramId: number): Promise<void> {
  if (!bot) return
  try {
    const digest = await buildMorningDigest(telegramId)
    const text = formatDigestMessage(digest)
    await bot.sendMessage(telegramId, text, {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [[
          { text: '📊 Открыть дайджест', web_app: { url: process.env.MINI_APP_URL || `https://${process.env.REPLIT_DEV_DOMAIN}` } },
        ]],
      },
    })
  } catch (err) {
    console.error(`Failed to send morning digest to ${telegramId}:`, err)
  }
}

function formatDigestMessage(digest: any): string {
  const statusEmoji = digest.readiness.status === 'alert' ? '🔴' : digest.readiness.status === 'watch' ? '🟡' : '🟢'
  const date = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

  let text = `🌅 *Утренний дайджест LOS*\n_${date}_\n\n`

  text += `${statusEmoji} *Readiness: ${digest.readiness.score}/100*\n`
  text += `${digest.readiness.recommendation}\n\n`

  if (digest.readiness.recovery_actions?.length > 0) {
    text += `💊 *Восстановление:*\n`
    digest.readiness.recovery_actions.slice(0, 3).forEach((a: string) => { text += `• ${a}\n` })
    text += '\n'
  }

  if (digest.neuro.suggested_window) {
    text += `⏰ *Пик продуктивности:* ${digest.neuro.suggested_window}\n\n`
  }

  if (digest.decision?.priorities?.length > 0) {
    text += `🎯 *Приоритеты дня:*\n`
    digest.decision.priorities.slice(0, 3).forEach((p: string, i: number) => {
      text += `${i + 1}. ${p}\n`
    })
    text += '\n'
  }

  if (digest.alerts?.length > 0) {
    digest.alerts.forEach((a: any) => { text += `${a.type === 'critical' ? '🔴' : '🟡'} ${a.message}\n` })
    text += '\n'
  }

  if (!digest.checklist_submitted) {
    text += `📋 _Чеклист не заполнен — данные могут быть неточными_`
  }

  return text
}
