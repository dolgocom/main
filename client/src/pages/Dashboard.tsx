import { useState, useEffect } from 'react'
import { apiClient, DigestResponse } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'
import { useNavigate } from 'react-router-dom'

function ScoreRing({ score, status }: { score: number; status: string }) {
  const color = status === 'alert' ? '#f87171' : status === 'watch' ? '#fbbf24' : '#34d399'
  const size = 100
  const r = 42
  const c = 2 * Math.PI * r
  const offset = c - (score / 100) * c

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={50} cy={50} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={8} />
        <circle
          cx={50} cy={50} r={r} fill="none"
          stroke={color} strokeWidth={8}
          strokeDasharray={c} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 26, fontWeight: 700, color }}>{score}</span>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>Готовность</span>
      </div>
    </div>
  )
}

function AlertBanner({ type, message }: { type: string; message: string }) {
  const classes: Record<string, string> = {
    critical: 'alert-critical', warning: 'alert-warning', info: 'alert-info',
  }
  const icons: Record<string, string> = { critical: '🔴', warning: '🟡', info: '🟣' }

  return (
    <div className={`alert-banner ${classes[type] || 'alert-info'}`}>
      <span>{icons[type] || '🔵'}</span>
      <span>{message}</span>
    </div>
  )
}

export default function Dashboard() {
  const [digest, setDigest] = useState<DigestResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useTelegram()
  const navigate = useNavigate()

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Доброе утро' : hour < 17 ? 'Добрый день' : 'Добрый вечер'
  const today = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

  useEffect(() => {
    loadDigest()
  }, [])

  async function loadDigest() {
    setLoading(true)
    setError(null)
    try {
      const data = await apiClient.getDailyDigest(user?.id)
      setDigest(data)
    } catch (e) {
      setError('Не удалось загрузить дайджест. Проверьте соединение.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner" />
          <span>Orchestrator собирает данные…</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <div className="empty-state-text">{error}</div>
          <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={loadDigest}>
            Повторить
          </button>
        </div>
      </div>
    )
  }

  if (!digest) return null

  return (
    <div className="page fade-in">
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 4 }}>
          {today.charAt(0).toUpperCase() + today.slice(1)}
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>
          {greeting}{user?.first_name ? `, ${user.first_name}` : ''}
        </h1>
      </div>

      {/* Alerts */}
      {digest.alerts.map((a, i) => (
        <AlertBanner key={i} type={a.type} message={a.message} />
      ))}

      {/* Checklist CTA */}
      {!digest.checklist_submitted && (
        <div className="card" style={{
          background: 'linear-gradient(135deg, rgba(108,99,255,0.2), rgba(167,139,250,0.1))',
          border: '1px solid rgba(108,99,255,0.3)',
          cursor: 'pointer',
        }} onClick={() => navigate('/checklist')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 32 }}>📋</span>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>Утренний чеклист не заполнен</div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>Внесите данные для точного анализа →</div>
            </div>
          </div>
        </div>
      )}

      {/* Neuro & Bio Status */}
      <div className="card">
        <div className="card-title">🧬 Neuro & Bio Status</div>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <ScoreRing score={digest.readiness.score} status={digest.readiness.status} />
          <div style={{ flex: 1 }}>
            <span className={`badge badge-${digest.readiness.status === 'alert' ? 'red' : digest.readiness.status === 'watch' ? 'yellow' : 'green'}`} style={{ marginBottom: 8, display: 'inline-flex' }}>
              {digest.readiness.status === 'alert' ? '⚠️ Перегруз' : digest.readiness.status === 'watch' ? '👀 Наблюдение' : '✅ Хорошее'}
            </span>
            <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.5 }}>
              {digest.readiness.recommendation}
            </p>
            {digest.readiness.signal_type === 'urgent' && (
              <span className="badge badge-red" style={{ marginTop: 8 }}>СРОЧНО</span>
            )}
          </div>
        </div>

        {digest.readiness.recovery_actions?.length > 0 && (
          <>
            <div className="divider" />
            <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 8 }}>Действия для восстановления:</div>
            {digest.readiness.recovery_actions.map((action, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, fontSize: 14 }}>
                <span style={{ color: '#34d399' }}>•</span>
                <span>{action}</span>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Schedule */}
      {digest.neuro.suggested_window && (
        <div className="card">
          <div className="card-title">🗓️ Оптимальный график</div>
          <div style={{ display: 'flex', align: 'center', gap: 10, marginBottom: 10 }}>
            <span style={{ fontSize: 13, color: '#94a3b8' }}>Пик продуктивности:</span>
            <span className="badge badge-purple">{digest.neuro.suggested_window}</span>
          </div>
          <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.5 }}>{digest.neuro.recommendation}</p>
          {digest.neuro.protected_blocks?.length > 0 && (
            <>
              <div className="divider" />
              <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 8 }}>Защищённые блоки:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 4 }}>
                {digest.neuro.protected_blocks.map((b, i) => (
                  <span key={i} className="tag">⚪ {b}</span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Esoteric */}
      {digest.esoteric && (
        <div className="card">
          <div className="card-title">✨ Эзотерический прогноз</div>
          <div style={{ marginBottom: 8 }}>
            <span className="badge badge-purple">{digest.esoteric.quality}</span>
          </div>
          <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.5 }}>
            {digest.esoteric.reasoning}
          </p>
        </div>
      )}

      {/* Decision Priorities */}
      {digest.decision && (
        <div className="card">
          <div className="card-title">🎯 Приоритеты дня</div>
          {digest.decision.priorities.map((p, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
              <div style={{
                width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                background: i === 0 ? '#6c63ff' : i === 1 ? '#a78bfa' : '#4c1d95',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
              }}>
                {i + 1}
              </div>
              <div style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.5 }}>{p}</div>
            </div>
          ))}
          {digest.decision.recommendation && (
            <>
              <div className="divider" />
              <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
                💡 {digest.decision.recommendation}
              </p>
            </>
          )}
        </div>
      )}

      <button className="btn btn-outline" onClick={loadDigest} style={{ marginTop: 8 }}>
        🔄 Обновить дайджест
      </button>
    </div>
  )
}
