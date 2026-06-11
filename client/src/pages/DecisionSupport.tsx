import { useState } from 'react'
import { apiClient, DecisionResponse } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'

const EXAMPLES = [
  'Подписать контракт с партнёром на следующей неделе?',
  'Стоит ли сейчас выходить на новый рынок?',
  'Провести переговоры о слиянии в этом месяце?',
]

function Lens({ icon, title, text, color }: { icon: string; title: string; text: string; color: string }) {
  return (
    <div style={{
      background: `${color}0d`,
      border: `1px solid ${color}22`,
      borderRadius: 14, padding: '14px 16px', marginBottom: 10,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 18 }}>{icon}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: 0.8 }}>{title}</span>
      </div>
      <p style={{ fontSize: 14, color: '#c4ccdd', lineHeight: 1.6 }}>{text}</p>
    </div>
  )
}

export default function DecisionSupport() {
  const { user, notify, haptic } = useTelegram()
  const [description, setDescription] = useState('')
  const [result, setResult] = useState<DecisionResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleAnalyze() {
    if (!description.trim()) return
    haptic('medium')
    setLoading(true); setError(null); setResult(null)
    try {
      const data = await apiClient.analyzeDecision({ description, telegramUserId: user?.id })
      notify('success')
      setResult(data)
    } catch {
      notify('error')
      setError('Не удалось выполнить анализ. Проверьте настройки и попробуйте снова.')
    } finally { setLoading(false) }
  }

  return (
    <div className="page fade-up">
      {/* Header */}
      <div style={{ marginBottom: 24, marginTop: 8 }}>
        <h1 className="section-title">Анализ решения</h1>
        <p style={{ fontSize: 14, color: '#5a6480', lineHeight: 1.5 }}>
          Опишите решение — агент проанализирует через 4 линзы
        </p>
      </div>

      {/* Input */}
      <div className="card">
        <div className="card-title">📝 Ваше решение</div>
        <textarea
          className="input-field"
          placeholder="Опишите решение которое нужно принять…"
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={4}
          style={{ marginBottom: 16 }}
        />

        {/* Examples */}
        {!description && (
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 11, color: '#5a6480', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, marginBottom: 10 }}>
              Примеры
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setDescription(ex)}
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 10, padding: '10px 14px',
                    textAlign: 'left', color: '#a0aec8', fontSize: 13,
                    cursor: 'pointer', transition: 'background 0.15s',
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={handleAnalyze}
          disabled={loading || !description.trim()}
        >
          {loading
            ? <><div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> Анализирую…</>
            : '🔍 Проанализировать'}
        </button>
      </div>

      {error && <div className="alert alert-critical">{error}</div>}

      {/* Loading state */}
      {loading && (
        <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
          <div style={{ marginBottom: 16 }}>
            {['💪 Физическая линза', '💰 Финансовая', '✨ Эзотерическая', '🤝 Репутационная'].map((l, i) => (
              <div key={i} style={{
                fontSize: 13, color: '#5a6480', padding: '6px 0',
                borderBottom: i < 3 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                animation: `fadeIn 0.3s ease ${i * 0.15}s both`,
              }}>
                <span style={{ marginRight: 8 }}>⏳</span>{l}
              </div>
            ))}
          </div>
          <p style={{ fontSize: 13, color: '#5a6480' }}>Orchestrator собирает контекст…</p>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="fade-up">
          {/* Overview */}
          <div className="card" style={{
            background: 'linear-gradient(135deg, rgba(124,107,255,0.12), rgba(167,139,250,0.05))',
            border: '1px solid rgba(124,107,255,0.2)',
          }}>
            <div className="card-title" style={{ color: '#7c6bff' }}>🤖 Общий анализ</div>
            <p style={{ fontSize: 15, color: '#e0e6f5', lineHeight: 1.7 }}>{result.analysis}</p>
          </div>

          {/* Lenses */}
          <div className="card">
            <div className="card-title">🔭 Линзы анализа</div>
            <Lens icon="💪" title="Физическая" text={result.lenses.physical} color="#22d3a3" />
            <Lens icon="💰" title="Финансовая" text={result.lenses.financial} color="#f59e0b" />
            <Lens icon="✨" title="Эзотерическая" text={result.lenses.esoteric} color="#a78bfa" />
            <Lens icon="🤝" title="Репутационная" text={result.lenses.reputational} color="#60a5fa" />
          </div>

          {/* Risks & Opportunities */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
            <div className="card" style={{ marginBottom: 0, borderColor: 'rgba(255,91,107,0.2)' }}>
              <div className="card-title" style={{ color: '#ff5b6b' }}>⚠ Риски</div>
              {result.risks.map((r, i) => (
                <div key={i} style={{ fontSize: 13, color: '#ffb3ba', marginBottom: 8, lineHeight: 1.5, display: 'flex', gap: 6 }}>
                  <span style={{ color: '#ff5b6b', flexShrink: 0 }}>•</span>{r}
                </div>
              ))}
            </div>
            <div className="card" style={{ marginBottom: 0, borderColor: 'rgba(34,211,163,0.2)' }}>
              <div className="card-title" style={{ color: '#22d3a3' }}>✓ Возможности</div>
              {result.opportunities.map((o, i) => (
                <div key={i} style={{ fontSize: 13, color: '#a7f3d0', marginBottom: 8, lineHeight: 1.5, display: 'flex', gap: 6 }}>
                  <span style={{ color: '#22d3a3', flexShrink: 0 }}>•</span>{o}
                </div>
              ))}
            </div>
          </div>

          {/* Timing */}
          <div className="card">
            <div className="card-title">⏱ Оптимальное время</div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 28 }}>📅</span>
              <p style={{ fontSize: 15, color: '#e0e6f5', fontWeight: 500 }}>{result.optimal_timing}</p>
            </div>
          </div>

          {/* Recommendation */}
          <div className="card" style={{
            background: 'linear-gradient(135deg, rgba(34,211,163,0.1), rgba(16,185,129,0.04))',
            border: '1px solid rgba(34,211,163,0.2)',
          }}>
            <div className="card-title" style={{ color: '#22d3a3' }}>💡 Итоговая рекомендация</div>
            <p style={{ fontSize: 15, color: '#e0e6f5', lineHeight: 1.7 }}>{result.recommendation}</p>
            <div className="divider" />
            <p style={{ fontSize: 12, color: '#5a6480' }}>
              Решение всегда за вами. Агент только анализирует.
            </p>
          </div>

          <button className="btn btn-secondary" onClick={() => { setResult(null); setDescription('') }}>
            ↩ Новый запрос
          </button>
        </div>
      )}
    </div>
  )
}
