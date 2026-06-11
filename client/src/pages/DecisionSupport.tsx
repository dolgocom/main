import { useState } from 'react'
import { apiClient, DecisionResponse } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'

function LensCard({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      borderRadius: 12,
      padding: '12px 14px',
      marginBottom: 8,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 18 }}>{icon}</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8' }}>{title}</span>
      </div>
      <p style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.5 }}>{text}</p>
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
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await apiClient.analyzeDecision({ description, telegramUserId: user?.id })
      notify('success')
      setResult(data)
    } catch {
      notify('error')
      setError('Не удалось выполнить анализ. Проверьте соединение и попробуйте снова.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page fade-in">
      <div style={{ marginBottom: 20 }}>
        <h1 className="section-title">🧠 Поддержка решений</h1>
        <p style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.5 }}>
          Опишите решение, которое нужно принять. Агент проанализирует его через несколько линз.
        </p>
      </div>

      <div className="card">
        <div className="card-title">📝 Описание решения</div>
        <textarea
          className="input-field"
          placeholder="Например: Стоит ли подписать контракт с партнёром X на следующей неделе? Сумма 50M, 3-летний горизонт…"
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={5}
          style={{ marginBottom: 12 }}
        />
        <button
          className="btn btn-primary"
          onClick={handleAnalyze}
          disabled={loading || !description.trim()}
        >
          {loading ? (
            <>
              <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
              Анализирую через все линзы…
            </>
          ) : '🔍 Анализировать решение'}
        </button>
      </div>

      {error && (
        <div className="alert-banner alert-critical" style={{ marginTop: 8 }}>
          ⚠️ {error}
        </div>
      )}

      {loading && (
        <div className="card" style={{ textAlign: 'center', padding: 24 }}>
          <div className="spinner" style={{ margin: '0 auto 12px' }} />
          <p style={{ color: '#94a3b8', fontSize: 14 }}>
            Orchestrator собирает контекст с агентов…
          </p>
          <p style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>
            Это может занять 15–30 секунд
          </p>
        </div>
      )}

      {result && (
        <div className="fade-in">
          {/* Overall analysis */}
          <div className="card" style={{
            background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(167,139,250,0.05))',
            border: '1px solid rgba(108,99,255,0.25)',
          }}>
            <div className="card-title">🤖 Общий анализ</div>
            <p style={{ fontSize: 15, color: '#e2e8f0', lineHeight: 1.6 }}>
              {result.analysis}
            </p>
          </div>

          {/* Lenses */}
          <div className="card">
            <div className="card-title">🔭 Анализ по линзам</div>
            <LensCard icon="💪" title="Физическая / биологическая" text={result.lenses.physical} />
            <LensCard icon="💰" title="Финансовая" text={result.lenses.financial} />
            <LensCard icon="✨" title="Эзотерическая" text={result.lenses.esoteric} />
            <LensCard icon="🤝" title="Репутационная" text={result.lenses.reputational} />
          </div>

          {/* Risks & Opportunities */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-title" style={{ color: '#f87171' }}>⚠️ Риски</div>
              {result.risks.map((r, i) => (
                <div key={i} style={{ fontSize: 13, color: '#fca5a5', marginBottom: 6, lineHeight: 1.4 }}>
                  • {r}
                </div>
              ))}
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="card-title" style={{ color: '#34d399' }}>✅ Возможности</div>
              {result.opportunities.map((o, i) => (
                <div key={i} style={{ fontSize: 13, color: '#6ee7b7', marginBottom: 6, lineHeight: 1.4 }}>
                  • {o}
                </div>
              ))}
            </div>
          </div>

          {/* Timing */}
          <div className="card" style={{ marginTop: 12 }}>
            <div className="card-title">⏱️ Оптимальное время</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 24 }}>🗓️</span>
              <span style={{ fontSize: 15, color: '#e2e8f0' }}>{result.optimal_timing}</span>
            </div>
          </div>

          {/* Final recommendation */}
          <div className="card" style={{
            background: 'linear-gradient(135deg, rgba(52,211,153,0.1), rgba(16,185,129,0.05))',
            border: '1px solid rgba(52,211,153,0.2)',
          }}>
            <div className="card-title" style={{ color: '#34d399' }}>💡 Итоговая рекомендация</div>
            <p style={{ fontSize: 15, color: '#e2e8f0', lineHeight: 1.6 }}>
              {result.recommendation}
            </p>
            <div className="divider" />
            <p style={{ fontSize: 12, color: '#64748b' }}>
              Решение всегда за вами. Агент только анализирует — не предписывает.
            </p>
          </div>

          <button
            className="btn btn-secondary"
            onClick={() => { setResult(null); setDescription('') }}
            style={{ marginTop: 8 }}
          >
            ↩️ Новый запрос
          </button>
        </div>
      )}
    </div>
  )
}
