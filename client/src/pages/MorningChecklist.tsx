import { useState } from 'react'
import { apiClient, ChecklistData } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'

function SliderRow({ label, emoji, value, onChange }: {
  label: string; emoji: string; value: number; onChange: (v: number) => void
}) {
  const color = value <= 3 ? '#ff5b6b' : value <= 6 ? '#f59e0b' : '#22d3a3'
  const pct = ((value - 1) / 9) * 100

  return (
    <div style={{ paddingBottom: 18, borderBottom: '1px solid rgba(255,255,255,0.07)', marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18 }}>{emoji}</span>
          <span style={{ fontSize: 15, fontWeight: 500, color: '#e0e6f5' }}>{label}</span>
        </div>
        <div style={{
          minWidth: 42, height: 42, borderRadius: 12,
          background: `${color}22`,
          border: `1.5px solid ${color}44`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: 18, color
        }}>{value}</div>
      </div>
      <div style={{ position: 'relative' }}>
        <div style={{
          position: 'absolute', top: '50%', left: 0,
          width: `${pct}%`, height: 6, borderRadius: 3,
          background: `linear-gradient(90deg, ${color}88, ${color})`,
          transform: 'translateY(-50%)', pointerEvents: 'none', zIndex: 1,
          transition: 'width 0.15s ease'
        }} />
        <input
          type="range" min={1} max={10} step={1} value={value}
          onChange={e => onChange(Number(e.target.value))}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 11, color: '#5a6480' }}>
        <span>Низкий</span><span>Средний</span><span>Высокий</span>
      </div>
    </div>
  )
}

function ToggleRow({ label, emoji, value, onChange, description }: {
  label: string; emoji: string; value: boolean; onChange: (v: boolean) => void; description?: string
}) {
  return (
    <div className="toggle-row">
      <div>
        <span className="toggle-label">
          <span style={{ fontSize: 20 }}>{emoji}</span>
          {label}
        </span>
        {description && <p style={{ fontSize: 12, color: '#5a6480', marginTop: 2, marginLeft: 30 }}>{description}</p>}
      </div>
      <label className="toggle">
        <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} />
        <span className="toggle-slider" />
      </label>
    </div>
  )
}

export default function MorningChecklist() {
  const { user, notify, haptic } = useTelegram()
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<ChecklistData>({
    energy: 5, focus: 5, mood: 5,
    workout: false, massage: false, alcohol: false,
    notes: '', telegramUserId: user?.id,
  })

  function update<K extends keyof ChecklistData>(key: K, val: ChecklistData[K]) {
    setForm(p => ({ ...p, [key]: val }))
    haptic('light')
  }

  async function handleSubmit() {
    setLoading(true); setError(null)
    try {
      await apiClient.submitChecklist({ ...form, telegramUserId: user?.id })
      notify('success')
      setSubmitted(true)
    } catch {
      notify('error')
      setError('Не удалось отправить данные. Попробуйте снова.')
    } finally { setLoading(false) }
  }

  if (submitted) {
    return (
      <div className="page" style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', minHeight: '85vh', textAlign: 'center'
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: 24,
          background: 'linear-gradient(135deg, #22d3a3, #34d399)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 36, marginBottom: 24,
          boxShadow: '0 16px 40px rgba(34,211,163,0.35)'
        }}>✓</div>
        <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 10 }}>Данные приняты!</h2>
        <p style={{ color: '#a0aec8', fontSize: 15, lineHeight: 1.7, maxWidth: 280 }}>
          Агенты получили ваши данные и обновят рекомендации в дайджесте.
        </p>
        <button
          className="btn btn-outline"
          style={{ marginTop: 32, width: 'auto', paddingLeft: 32, paddingRight: 32 }}
          onClick={() => setSubmitted(false)}
        >Заполнить заново</button>
      </div>
    )
  }

  const avgScore = Math.round((form.energy + form.focus + form.mood) / 3)
  const avgColor = avgScore <= 3 ? '#ff5b6b' : avgScore <= 6 ? '#f59e0b' : '#22d3a3'

  return (
    <div className="page fade-up">
      {/* Header */}
      <div style={{ marginBottom: 24, marginTop: 8 }}>
        <p style={{ fontSize: 13, color: '#5a6480', marginBottom: 6, fontWeight: 500 }}>
          {new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h1 className="section-title">Утренний чеклист</h1>
        <p style={{ fontSize: 14, color: '#5a6480', lineHeight: 1.5 }}>
          Ваши данные улучшают точность анализа агентов
        </p>
      </div>

      {/* State sliders */}
      <div className="card">
        <div className="card-title">🧬 Субъективное состояние</div>
        <SliderRow label="Уровень энергии" emoji="⚡" value={form.energy} onChange={v => update('energy', v)} />
        <SliderRow label="Фокус" emoji="🎯" value={form.focus} onChange={v => update('focus', v)} />
        <div style={{ paddingBottom: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 18 }}>😊</span>
              <span style={{ fontSize: 15, fontWeight: 500, color: '#e0e6f5' }}>Настроение</span>
            </div>
            <div style={{
              minWidth: 42, height: 42, borderRadius: 12,
              background: `${(form.mood <= 3 ? '#ff5b6b' : form.mood <= 6 ? '#f59e0b' : '#22d3a3')}22`,
              border: `1.5px solid ${(form.mood <= 3 ? '#ff5b6b' : form.mood <= 6 ? '#f59e0b' : '#22d3a3')}44`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: 18,
              color: form.mood <= 3 ? '#ff5b6b' : form.mood <= 6 ? '#f59e0b' : '#22d3a3'
            }}>{form.mood}</div>
          </div>
          <input
            type="range" min={1} max={10} step={1} value={form.mood}
            onChange={e => update('mood', Number(e.target.value))}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 11, color: '#5a6480' }}>
            <span>Низкое</span><span>Среднее</span><span>Отличное</span>
          </div>
        </div>
      </div>

      {/* Activations */}
      <div className="card">
        <div className="card-title">⚡ Активации</div>
        <ToggleRow label="Тренировка" emoji="🏋️" value={form.workout} onChange={v => update('workout', v)} description="Была физическая активность" />
        <ToggleRow label="Массаж" emoji="💆" value={form.massage} onChange={v => update('massage', v)} description="Утренний массаж или SPA" />
        <ToggleRow label="Алкоголь" emoji="🍷" value={form.alcohol} onChange={v => update('alcohol', v)} description="Употреблял вчера/сегодня" />
      </div>

      {/* Notes */}
      <div className="card">
        <div className="card-title">📝 Заметки</div>
        <textarea
          className="input-field"
          placeholder="Особые обстоятельства, самочувствие, важные события…"
          value={form.notes}
          onChange={e => update('notes', e.target.value)}
          rows={3}
        />
      </div>

      {/* Summary bar */}
      <div style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 20, padding: '16px 20px', marginBottom: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', gap: 20 }}>
          {[
            { label: 'Энергия', value: form.energy, emoji: '⚡' },
            { label: 'Фокус', value: form.focus, emoji: '🎯' },
            { label: 'Настроение', value: form.mood, emoji: '😊' },
          ].map(item => {
            const c = item.value <= 3 ? '#ff5b6b' : item.value <= 6 ? '#f59e0b' : '#22d3a3'
            return (
              <div key={item.label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: '#5a6480', marginBottom: 3 }}>{item.emoji}</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: c }}>{item.value}</div>
              </div>
            )
          })}
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#5a6480', marginBottom: 3 }}>Средний</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: avgColor }}>{avgScore}</div>
        </div>
      </div>

      {error && <div className="alert alert-critical" style={{ marginBottom: 12 }}>⚠️ {error}</div>}

      <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
        {loading
          ? <><div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> Отправляю агентам…</>
          : '✓ Отправить данные'}
      </button>
    </div>
  )
}
