import { useState } from 'react'
import { apiClient, ChecklistData } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'

const sliderLabels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']

function SliderField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const color = value <= 3 ? '#f87171' : value <= 6 ? '#fbbf24' : '#34d399'
  return (
    <div className="input-group">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <label className="input-label" style={{ marginBottom: 0 }}>{label}</label>
        <span style={{ fontSize: 22, fontWeight: 700, color }}>{value}</span>
      </div>
      <div className="slider-container">
        <div className="slider-labels">
          <span>Низкий</span>
          <span>Средний</span>
          <span>Высокий</span>
        </div>
        <input
          type="range" min={1} max={10} step={1} value={value}
          onChange={e => onChange(Number(e.target.value))}
          style={{ '--thumb-color': color } as React.CSSProperties}
        />
      </div>
    </div>
  )
}

function ToggleField({ label, emoji, value, onChange }: {
  label: string; emoji: string; value: boolean; onChange: (v: boolean) => void
}) {
  return (
    <div className="toggle-row">
      <span className="toggle-label">{emoji} {label}</span>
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
    energy: 5,
    focus: 5,
    mood: 5,
    workout: false,
    massage: false,
    alcohol: false,
    notes: '',
    telegramUserId: user?.id,
  })

  function update<K extends keyof ChecklistData>(key: K, val: ChecklistData[K]) {
    setForm(prev => ({ ...prev, [key]: val }))
    haptic('light')
  }

  async function handleSubmit() {
    setLoading(true)
    setError(null)
    try {
      await apiClient.submitChecklist({ ...form, telegramUserId: user?.id })
      notify('success')
      setSubmitted(true)
    } catch {
      notify('error')
      setError('Не удалось отправить данные. Попробуйте снова.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="page fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', textAlign: 'center' }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Чеклист заполнен!</h2>
        <p style={{ color: '#94a3b8', fontSize: 15, lineHeight: 1.6, maxWidth: 280 }}>
          Данные переданы агентам. Дайджест обновлён с учётом вашего состояния.
        </p>
        <button
          className="btn btn-primary"
          style={{ marginTop: 32, width: 'auto', paddingLeft: 32, paddingRight: 32 }}
          onClick={() => setSubmitted(false)}
        >
          Заполнить заново
        </button>
      </div>
    )
  }

  return (
    <div className="page fade-in">
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 4 }}>
          {new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
        <h1 className="section-title">Утренний чеклист</h1>
        <p style={{ fontSize: 14, color: '#94a3b8' }}>
          Ваши данные улучшают точность рекомендаций агентов
        </p>
      </div>

      {/* Subjective state */}
      <div className="card">
        <div className="card-title">🧬 Субъективное состояние</div>
        <SliderField label="Уровень энергии" value={form.energy} onChange={v => update('energy', v)} />
        <SliderField label="Фокус и концентрация" value={form.focus} onChange={v => update('focus', v)} />
        <SliderField label="Настроение" value={form.mood} onChange={v => update('mood', v)} />
      </div>

      {/* Activations */}
      <div className="card">
        <div className="card-title">⚡ Активации за прошедший день</div>
        <ToggleField
          label="Была тренировка"
          emoji="🏋️"
          value={form.workout}
          onChange={v => update('workout', v)}
        />
        <ToggleField
          label="Был утренний массаж"
          emoji="💆"
          value={form.massage}
          onChange={v => update('massage', v)}
        />
        <ToggleField
          label="Был алкоголь"
          emoji="🍷"
          value={form.alcohol}
          onChange={v => update('alcohol', v)}
        />
      </div>

      {/* Notes */}
      <div className="card">
        <div className="card-title">📝 Дополнительные заметки</div>
        <textarea
          className="input-field"
          placeholder="Особые обстоятельства, самочувствие, важные события…"
          value={form.notes}
          onChange={e => update('notes', e.target.value)}
          rows={3}
        />
      </div>

      {/* Summary */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, rgba(108,99,255,0.1), rgba(52,211,153,0.05))',
        border: '1px solid rgba(108,99,255,0.2)',
      }}>
        <div className="card-title">📊 Сводка</div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-around', textAlign: 'center' }}>
          {[
            { label: 'Энергия', value: form.energy, icon: '⚡' },
            { label: 'Фокус', value: form.focus, icon: '🎯' },
            { label: 'Настроение', value: form.mood, icon: '😊' },
          ].map(item => {
            const color = item.value <= 3 ? '#f87171' : item.value <= 6 ? '#fbbf24' : '#34d399'
            return (
              <div key={item.label}>
                <div style={{ fontSize: 20 }}>{item.icon}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color }}>{item.value}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{item.label}</div>
              </div>
            )
          })}
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' as const }}>
          {form.workout && <span className="tag">🏋️ Тренировка</span>}
          {form.massage && <span className="tag">💆 Массаж</span>}
          {form.alcohol && <span className="tag">🍷 Алкоголь</span>}
        </div>
      </div>

      {error && (
        <div className="alert-banner alert-critical">{error}</div>
      )}

      <button
        className="btn btn-primary"
        onClick={handleSubmit}
        disabled={loading}
        style={{ marginTop: 8 }}
      >
        {loading ? (
          <>
            <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
            Отправляю агентам…
          </>
        ) : '✅ Отправить данные'}
      </button>
    </div>
  )
}
