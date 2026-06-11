import { useState, useEffect } from 'react'
import { apiClient, SettingsData, OuraSyncResponse } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="card"><div className="card-title">{title}</div>{children}</div>
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <span style={{ fontSize: 14, color: '#4a5c50' }}>{label}</span>
      <span style={{ fontSize: 14, color: '#d0dcd3', fontWeight: 500 }}>{value}</span>
    </div>
  )
}

export default function Settings() {
  const { user, notify } = useTelegram()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [ouraStatus, setOuraStatus] = useState<OuraSyncResponse | null>(null)
  const [form, setForm] = useState<SettingsData>({
    name: '', birthDate: '', birthTime: '', birthPlace: '',
    timezone: 'Europe/Moscow', telegramUserId: user?.id,
  })

  useEffect(() => { loadSettings() }, [])

  async function loadSettings() {
    try { setForm({ ...await apiClient.getSettings(user?.id), telegramUserId: user?.id }) }
    catch { } finally { setLoading(false) }
  }

  function update<K extends keyof SettingsData>(key: K, val: SettingsData[K]) {
    setForm(p => ({ ...p, [key]: val })); setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    try { await apiClient.saveSettings({ ...form, telegramUserId: user?.id }); notify('success'); setSaved(true) }
    catch { notify('error') } finally { setSaving(false) }
  }

  async function handleOuraSync() {
    setSyncing(true); setOuraStatus(null)
    try {
      const s = await apiClient.syncOura(user?.id)
      setOuraStatus(s); if (s.synced) notify('success')
    } catch { setOuraStatus({ synced: false, message: 'Ошибка подключения к Oura API' }) }
    finally { setSyncing(false) }
  }

  if (loading) {
    return (
      <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
        <div className="loading"><div className="spinner" /><span>Загружаю настройки…</span></div>
      </div>
    )
  }

  const initials = (form.name || user?.first_name || '?').charAt(0).toUpperCase()

  return (
    <div className="page fade-up">
      <div style={{ marginBottom: 24, marginTop: 8 }}>
        <h1 className="section-title">Настройки</h1>
      </div>

      {/* User card */}
      <div style={{
        background: 'rgba(29,185,106,0.07)',
        border: '1px solid rgba(29,185,106,0.15)',
        borderRadius: 20, padding: '18px 20px', marginBottom: 12,
        display: 'flex', alignItems: 'center', gap: 16,
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: 16, flexShrink: 0,
          background: 'linear-gradient(135deg, #1db96a, #34d399)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, fontWeight: 800, color: '#051208',
          boxShadow: '0 8px 20px rgba(29,185,106,0.25)'
        }}>{initials}</div>
        <div>
          <p style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.2 }}>
            {form.name || user?.first_name || 'Владелец'}
          </p>
          <p style={{ fontSize: 13, color: '#4a5c50', marginTop: 3 }}>
            {user?.username ? `@${user.username}` : `Telegram ID: ${user?.id || '—'}`}
          </p>
        </div>
      </div>

      <Section title="👤 Профиль">
        <div className="input-group">
          <label className="input-label">Имя</label>
          <input className="input-field" placeholder="Как к вам обращаться" value={form.name} onChange={e => update('name', e.target.value)} />
        </div>
        <div className="input-group">
          <label className="input-label">Часовой пояс</label>
          <select className="input-field" value={form.timezone} onChange={e => update('timezone', e.target.value)}>
            <option value="Europe/Moscow">🇷🇺 Москва (UTC+3)</option>
            <option value="Asia/Dubai">🇦🇪 Дубай (UTC+4)</option>
            <option value="Europe/London">🇬🇧 Лондон (UTC+0/+1)</option>
            <option value="America/New_York">🇺🇸 Нью-Йорк (UTC-5/-4)</option>
            <option value="Asia/Almaty">🇰🇿 Алматы (UTC+5)</option>
          </select>
        </div>
      </Section>

      <Section title="✨ Натальные данные">
        <p style={{ fontSize: 13, color: '#4a5c50', marginBottom: 16, lineHeight: 1.6 }}>
          Для астрологии и матрицы судьбы (Esoteric Agent · Фаза 3)
        </p>
        <div className="input-group">
          <label className="input-label">Дата рождения</label>
          <input type="date" className="input-field" value={form.birthDate} onChange={e => update('birthDate', e.target.value)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="input-group">
            <label className="input-label">Время</label>
            <input type="time" className="input-field" value={form.birthTime} onChange={e => update('birthTime', e.target.value)} />
          </div>
          <div className="input-group">
            <label className="input-label">Место</label>
            <input className="input-field" placeholder="Город" value={form.birthPlace} onChange={e => update('birthPlace', e.target.value)} />
          </div>
        </div>
      </Section>

      <Section title="💍 Oura Ring">
        <p style={{ fontSize: 13, color: '#4a5c50', marginBottom: 14, lineHeight: 1.6 }}>
          Токен задаётся через секрет{' '}
          <code style={{ fontSize: 12, background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 6 }}>OURA_ACCESS_TOKEN</code>
        </p>
        {ouraStatus && (
          <div className={`alert ${ouraStatus.synced ? 'alert-info' : 'alert-critical'}`} style={{ marginBottom: 12 }}>
            {ouraStatus.synced ? '✓ ' : '✗ '}{ouraStatus.message}
          </div>
        )}
        <button className="btn btn-secondary" onClick={handleOuraSync} disabled={syncing}>
          {syncing ? <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />Синхронизирую…</> : '↻ Синхронизировать Oura'}
        </button>
      </Section>

      <Section title="🔔 Расписание">
        <InfoRow label="Утренний дайджест" value="07:00 MSK" />
        <InfoRow label="Вечерний брифинг" value="22:00 MSK" />
        <div style={{ padding: '10px 0' }}>
          <span style={{ fontSize: 14, color: '#4a5c50' }}>Критические сигналы</span>
          <div style={{ marginTop: 6 }}><span className="badge badge-red">Мгновенно</span></div>
        </div>
        <div className="divider" style={{ marginBottom: 10 }} />
        <p style={{ fontSize: 12, color: '#4a5c50', lineHeight: 1.6 }}>
          При командировках Orchestrator адаптирует время под локальный часовой пояс.
        </p>
      </Section>

      <Section title="🚀 Фазы разработки">
        {[
          { phase: 'MVP', name: 'Orchestrator · Bot · Neuro & Bio · Decision', status: 'active' },
          { phase: '2', name: 'Health · Treasury · Network', status: 'planned' },
          { phase: '3', name: 'Esoteric · Communication · Dashboard', status: 'planned' },
        ].map(item => (
          <div key={item.phase} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10, flexShrink: 0,
              background: item.status === 'active' ? 'rgba(29,185,106,0.12)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${item.status === 'active' ? 'rgba(29,185,106,0.25)' : 'rgba(255,255,255,0.06)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 800,
              color: item.status === 'active' ? '#1db96a' : '#4a5c50'
            }}>{item.phase}</div>
            <p style={{ fontSize: 13, color: item.status === 'active' ? '#d0dcd3' : '#4a5c50', flex: 1, lineHeight: 1.4 }}>
              {item.name}
            </p>
            {item.status === 'active' && <span className="badge badge-green" style={{ fontSize: 11 }}>Активна</span>}
          </div>
        ))}
      </Section>

      <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ marginTop: 4 }}>
        {saving ? <><div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />Сохраняю…</> : saved ? '✓ Сохранено!' : '↓ Сохранить'}
      </button>
    </div>
  )
}
