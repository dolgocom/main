import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DB_DIR = path.join(process.cwd(), 'data')
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true })

const db = new Database(path.join(DB_DIR, 'los.db'))

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER UNIQUE,
    name TEXT DEFAULT '',
    birth_date TEXT DEFAULT '',
    birth_time TEXT DEFAULT '',
    birth_place TEXT DEFAULT '',
    timezone TEXT DEFAULT 'Europe/Moscow',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS daily_checklist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER,
    date TEXT NOT NULL,
    energy INTEGER DEFAULT 5,
    focus INTEGER DEFAULT 5,
    mood INTEGER DEFAULT 5,
    workout INTEGER DEFAULT 0,
    massage INTEGER DEFAULT 0,
    alcohol INTEGER DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(telegram_id, date)
  );

  CREATE TABLE IF NOT EXISTS oura_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER,
    date TEXT NOT NULL,
    readiness_score INTEGER,
    hrv INTEGER,
    sleep_hours REAL,
    resting_hr INTEGER,
    raw_json TEXT,
    synced_at TEXT DEFAULT (datetime('now')),
    UNIQUE(telegram_id, date)
  );

  CREATE TABLE IF NOT EXISTS agent_memory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER,
    agent TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(telegram_id, agent, key)
  );

  CREATE TABLE IF NOT EXISTS digests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER,
    date TEXT NOT NULL,
    type TEXT DEFAULT 'morning',
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS decision_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER,
    description TEXT NOT NULL,
    analysis TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
`)

export function getOrCreateUser(telegramId: number) {
  const existing = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId)
  if (existing) return existing
  db.prepare('INSERT OR IGNORE INTO users (telegram_id) VALUES (?)').run(telegramId)
  return db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId)
}

export function updateUserSettings(telegramId: number, settings: {
  name?: string; birth_date?: string; birth_time?: string;
  birth_place?: string; timezone?: string;
}) {
  db.prepare(`
    UPDATE users SET name = COALESCE(?, name), birth_date = COALESCE(?, birth_date),
    birth_time = COALESCE(?, birth_time), birth_place = COALESCE(?, birth_place),
    timezone = COALESCE(?, timezone), updated_at = datetime('now')
    WHERE telegram_id = ?
  `).run(settings.name ?? null, settings.birth_date ?? null, settings.birth_time ?? null,
         settings.birth_place ?? null, settings.timezone ?? null, telegramId)
}

export function getUserSettings(telegramId: number) {
  return db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId) as any
}

export function saveChecklist(data: {
  telegramId: number; date: string; energy: number; focus: number; mood: number;
  workout: boolean; massage: boolean; alcohol: boolean; notes: string;
}) {
  return db.prepare(`
    INSERT INTO daily_checklist (telegram_id, date, energy, focus, mood, workout, massage, alcohol, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(telegram_id, date) DO UPDATE SET
    energy = excluded.energy, focus = excluded.focus, mood = excluded.mood,
    workout = excluded.workout, massage = excluded.massage, alcohol = excluded.alcohol, notes = excluded.notes
  `).run(data.telegramId, data.date, data.energy, data.focus, data.mood,
         data.workout ? 1 : 0, data.massage ? 1 : 0, data.alcohol ? 1 : 0, data.notes)
}

export function getTodayChecklist(telegramId: number, date: string) {
  return db.prepare('SELECT * FROM daily_checklist WHERE telegram_id = ? AND date = ?').get(telegramId, date) as any
}

export function getChecklistHistory(telegramId: number, limit = 30) {
  return db.prepare(`
    SELECT c.date, c.energy, c.focus, c.mood, COALESCE(o.readiness_score, 0) as readiness_score
    FROM daily_checklist c
    LEFT JOIN oura_data o ON o.telegram_id = c.telegram_id AND o.date = c.date
    WHERE c.telegram_id = ? ORDER BY c.date DESC LIMIT ?
  `).all(telegramId, limit) as any[]
}

export function saveOuraData(data: {
  telegramId: number; date: string; readiness_score?: number;
  hrv?: number; sleep_hours?: number; resting_hr?: number; raw_json?: string;
}) {
  return db.prepare(`
    INSERT INTO oura_data (telegram_id, date, readiness_score, hrv, sleep_hours, resting_hr, raw_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(telegram_id, date) DO UPDATE SET
    readiness_score = excluded.readiness_score, hrv = excluded.hrv,
    sleep_hours = excluded.sleep_hours, resting_hr = excluded.resting_hr,
    raw_json = excluded.raw_json, synced_at = datetime('now')
  `).run(data.telegramId, data.date, data.readiness_score ?? null, data.hrv ?? null,
         data.sleep_hours ?? null, data.resting_hr ?? null, data.raw_json ?? null)
}

export function getLatestOuraData(telegramId: number) {
  return db.prepare('SELECT * FROM oura_data WHERE telegram_id = ? ORDER BY date DESC LIMIT 1').get(telegramId) as any
}

export function setMemory(telegramId: number, agent: string, key: string, value: string) {
  db.prepare(`
    INSERT INTO agent_memory (telegram_id, agent, key, value)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(telegram_id, agent, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `).run(telegramId, agent, key, value)
}

export function getMemory(telegramId: number, agent: string, key: string): string | null {
  const row = db.prepare('SELECT value FROM agent_memory WHERE telegram_id = ? AND agent = ? AND key = ?')
    .get(telegramId, agent, key) as any
  return row?.value ?? null
}

export function saveDigest(telegramId: number, type: string, content: string) {
  db.prepare('INSERT INTO digests (telegram_id, date, type, content) VALUES (?, date("now"), ?, ?)')
    .run(telegramId, type, content)
}

export function saveDecision(telegramId: number, description: string, analysis: string) {
  db.prepare('INSERT INTO decision_history (telegram_id, description, analysis) VALUES (?, ?, ?)')
    .run(telegramId, description, analysis)
}

export default db
