import { useState, useEffect } from 'react'
import { apiClient, SettingsData, OuraSyncResponse } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'

export default function Settings() {
  const { user, notify } = useTelegram()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [ouraStatus, setOuraStatus] = useState<OuraSyncResponse | null>(null)

  const [form, setForm] = useState<SettingsData>({
    name: '',
    birthDate: '',
    birthTime: '',
    birthPlace: '',
    timezone: 'Europe/Moscow',
    telegramUserId: user?.id,
  })

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    try {
      const data = await apiClient.getSettings(user?.id)
      setForm({ ...data, telegramUserId: user?.id })
    } catch {
      // use defaults
    } finally {
      setLoading(false)
    }
  }

  function update<K extends keyof SettingsData>(key: K, val: SettingsData[K]) {
    setForm(prev => ({ ...prev, [key]: val }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      await apiClient.saveSettings({ ...form, telegramUserId: user?.id })
      notify('success')
      setSaved(true)
    } catch {
      notify('error')
    } finally {
      setSaving(false)
    }
  }

  async function handleOuraSync() {
    setSyncing(true)
    setOuraStatus(null)
    try {
      const status = await apiClient.syncOura(user?.id)
      setOuraStatus(status)
      if (status.synced) notify('success')
    } catch {
      setOuraStatus({ synced: false, message: 'Ошибка синхронизации. Проверьте токен Oura.' })
    } finally {
      setSyncing(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner" />
          <span>Загружаю настройки…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="page fade-in">
      <div style={{ marginBottom: 20 }}>
        <h1 className="section-title">⚙️ Настройки</h1>
      </div>

      {/* User info */}
      {user && (
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: '50%',
            background: 'linear-gradient(135deg, #6c63ff, #a78bfa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, fontWeight: 700, flexShrink: 0,
          }}>
            {user.first_name?.[0] || '?'}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>
              {user.first_name} {user.last_name || ''}
            </div>
            <div style={{ fontSize: 13, color: '#64748b' }}>
              {user.username ? `@${user.username}` : `ID: ${user.id}`}
            </div>
          </div>
        </div>
      )}

      {/* Profile */}
      <div className="card">
        <div className="card-title">👤 Профиль владельца</div>
        <div className="input-group">
          <label className="input-label">Имя</label>
          <input
            className="input-field"
            placeholder="Как к вам обращаться"
            value={form.name}
            onChange={e => update('name', e.target.value)}
          />
        </div>
        <div className="input-group">
          <label className="input-label">Часовой пояс</label>
          <select
            className="input-field"
            value={form.timezone}
            onChange={e => update('timezone', e.target.value)}
          >
            <option value="Europe/Moscow">Москва (UTC+3)</option>
            <option value="Asia/Dubai">Дубай (UTC+4)</option>
            <option value="Europe/London">Лондон (UTC+0/+1)</option>
            <option value="America/New_York">Нью-Йорк (UTC-5/-4)</option>
            <option value="Asia/Almaty">Алматы (UTC+5)</option>
            <option value="Asia/Tashkent">Ташкент (UTC+5)</option>
          </select>
        </div>
      </div>

      {/* Natal data for Esoteric Agent */}
      <div className="card">
        <div className="card-title">✨ Натальные данные <span className="badge badge-purple" style={{ marginLeft: 6, fontSize: 11 }}>Esoteric Agent</span></div>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 14, lineHeight: 1.5 }}>
          Требуются для астрологии и матрицы судьбы. Без них агент работает только с нумерологией.
        </p>
        <div className="input-group">
          <label className="input-label">Дата рождения</label>
          <input
            type="date"
            className="input-field"
            value={form.birthDate}
            onChange={e => update('birthDate', e.target.value)}
          />
        </div>
        <div className="input-group">
          <label className="input-label">Время рождения</label>
          <input
            type="time"
            className="input-field"
            value={form.birthTime}
            onChange={e => update('birthTime', e.target.value)}
          />
        </div>
        <div className="input-group">
          <label className="input-label">Место рождения</label>
          <input
            className="input-field"
            placeholder="Город, страна"
            value={form.birthPlace}
            onChange={e => update('birthPlace', e.target.value)}
          />
        </div>
      </div>

      {/* Oura integration */}
      <div className="card">
        <div className="card-title">💍 Oura Ring</div>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 14, lineHeight: 1.5 }}>
          Токен настраивается через переменную OURA_ACCESS_TOKEN на сервере.
        </p>
        {ouraStatus && (
          <div className={`alert-banner ${ouraStatus.synced ? 'alert-info' : 'alert-critical'}`} style={{ marginBottom: 12 }}>
            {ouraStatus.synced ? '✅' : '❌'} {ouraStatus.message}
            {ouraStatus.synced && ouraStatus.readiness_score && (
              <span style={{ marginLeft: 8 }}>Readiness: <strong>{ouraStatus.readiness_score}</strong></span>
            )}
          </div>
        )}
        <button
          className="btn btn-secondary"
          onClick={handleOuraSync}
          disabled={syncing}
        >
          {syncing ? (
            <>
              <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
              Синхронизирую…
            </>
          ) : '🔄 Синхронизировать Oura'}
        </button>
      </div>

      {/* Notifications info */}
      <div className="card">
        <div className="card-title">🔔 Уведомления</div>
        <div style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.6 }}>
          <div style={{ marginBottom: 8 }}>🌅 <strong>07:00 MSK</strong> — Утренний дайджест</div>
          <div style={{ marginBottom: 8 }}>🌙 <strong>22:00 MSK</strong> — Вечерний брифинг</div>
          <div>🔴 Критические сигналы — мгновенно</div>
        </div>
        <div className="divider" />
        <p style={{ fontSize: 12, color: '#64748b' }}>
          Время брифингов адаптируется при командировках (уточняется у Ани).
        </p>
      </div>

      <button
        className="btn btn-primary"
        onClick={handleSave}
        disabled={saving}
        style={{ marginTop: 8 }}
      >
        {saving ? (
          <>
            <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
            Сохраняю…
          </>
        ) : saved ? '✅ Сохранено!' : '💾 Сохранить настройки'}
      </button>
    </div>
  )
}
