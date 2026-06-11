import { useState, useEffect } from 'react'
import { apiClient, DigestResponse } from '../utils/api'
import { useTelegram } from '../hooks/useTelegram'
import { useNavigate } from 'react-router-dom'

function ReadinessRing({ score, status }: { score: number; status: string }) {
  const color = status === 'alert' ? '#ff5b6b' : status === 'watch' ? '#f59e0b' : '#22d3a3'
  const glow = status === 'alert' ? 'rgba(255,91,107,0.4)' : status === 'watch' ? 'rgba(245,158,11,0.4)' : 'rgba(34,211,163,0.4)'
  const size = 110
  const r = 46
  const c = 2 * Math.PI * r
  const offset = c - (score / 100) * c

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={55} cy={55} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={9} />
        <circle
          cx={55} cy={55} r={r} fill="none"
          stroke={color} strokeWidth={9}
          strokeDasharray={c} strokeDashoffset={offset}
          strokeLinecap="round"
          filter={`drop-shadow(0 0 6px ${glow})`}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
      }}>
        <span style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1 }}>{score}</span>
        <span style={{ fontSize: 9, color: '#5a6480', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: 600 }}>Readiness</span>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'alert') return <span className="badge badge-red">⚡ Перегруз</span>
  if (status === 'watch') return <span className="badge badge-yellow">👁 Наблюдение</span>
  return <span className="badge badge-green">✓ Отличное</span>
}

export default function Dashboard() {
  const [digest, setDigest] = useState<DigestResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useTelegram()
  const navigate = useNavigate()

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 6 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 17 ? 'Добрый день' : 'Добрый вечер'
  const todayStr = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

  useEffect(() => { loadDigest() }, [])

  async function loadDigest() {
    setLoading(true); setError(null)
    try { setDigest(await apiClient.getDailyDigest(user?.id)) }
    catch { setError('Не удалось загрузить дайджест') }
    finally { setLoading(false) }
  }

  if (loading) {
    return (
      <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: 20,
            background: 'linear-gradient(135deg, #7c6bff, #a78bfa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, margin: '0 auto 20px',
            boxShadow: '0 12px 32px rgba(124,107,255,0.35)'
          }}>🧠</div>
          <div className="spinner" style={{ margin: '0 auto 14px' }} />
          <p style={{ color: '#a0aec8', fontSize: 14 }}>Orchestrator собирает данные…</p>
        </div>
      </div>
    )
  }

  if (error || !digest) {
    return (
      <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
        <div className="empty-state">
          <span className="empty-icon">⚠️</span>
          <p className="empty-text" style={{ marginBottom: 24 }}>{error}</p>
          <button className="btn btn-primary" style={{ width: 'auto', paddingLeft: 32, paddingRight: 32 }} onClick={loadDigest}>Повторить</button>
        </div>
      </div>
    )
  }

  return (
    <div className="page fade-up">
      {/* Header */}
      <div style={{ marginBottom: 24, marginTop: 8 }}>
        <p style={{ fontSize: 13, color: '#5a6480', marginBottom: 6, fontWeight: 500 }}>
          {todayStr.charAt(0).toUpperCase() + todayStr.slice(1)}
        </p>
        <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: -0.8, lineHeight: 1.1 }}>
          {greeting}{user?.first_name ? `,` : ''}<br />
          {user?.first_name || 'LOS System'}
        </h1>
      </div>

      {/* Alerts */}
      {digest.alerts.map((a, i) => (
        <div key={i} className={`alert alert-${a.type}`}>
          <span style={{ flexShrink: 0 }}>{a.type === 'critical' ? '🔴' : a.type === 'warning' ? '🟡' : '🟣'}</span>
          <span>{a.message}</span>
        </div>
      ))}

      {/* Checklist CTA */}
      {!digest.checklist_submitted && (
        <div
          onClick={() => navigate('/checklist')}
          style={{
            background: 'linear-gradient(135deg, rgba(124,107,255,0.18), rgba(167,139,250,0.08))',
            border: '1px solid rgba(124,107,255,0.3)',
            borderRadius: 20, padding: 18, marginBottom: 12,
            display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
          }}
        >
          <div style={{
            width: 48, height: 48, borderRadius: 14, flexShrink: 0,
            background: 'rgba(124,107,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22
          }}>📋</div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 3 }}>Чеклист не заполнен</p>
            <p style={{ fontSize: 13, color: '#a0aec8' }}>Внесите данные → точный анализ</p>
          </div>
          <span style={{ color: '#7c6bff', fontSize: 18 }}>›</span>
        </div>
      )}

      {/* Neuro & Bio */}
      <div className="card">
        <div className="card-title">🧬 Neuro & Bio Status</div>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
          <ReadinessRing score={digest.readiness.score} status={digest.readiness.status} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <StatusBadge status={digest.readiness.status} />
            <p style={{ fontSize: 14, color: '#c4ccdd', lineHeight: 1.6, marginTop: 10 }}>
              {digest.readiness.recommendation}
            </p>
          </div>
        </div>

        {digest.readiness.recovery_actions?.length > 0 && (
          <>
            <div className="divider" />
            <p style={{ fontSize: 11, color: '#5a6480', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, marginBottom: 10 }}>
              Восстановление
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {digest.readiness.recovery_actions.map((a, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div style={{
                    width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                    background: 'var(--green)'
                  }} />
                  <span style={{ fontSize: 14, color: '#c4ccdd' }}>{a}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Schedule */}
      {digest.neuro.suggested_window && (
        <div className="card">
          <div className="card-title">⏰ Оптимальный график</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{
              background: 'rgba(124,107,255,0.15)', border: '1px solid rgba(124,107,255,0.25)',
              borderRadius: 12, padding: '8px 16px',
            }}>
              <span style={{ fontSize: 16, fontWeight: 800, color: '#a78bfa' }}>{digest.neuro.suggested_window}</span>
            </div>
            <span style={{ fontSize: 13, color: '#5a6480' }}>пик продуктивности</span>
          </div>
          <p style={{ fontSize: 14, color: '#c4ccdd', lineHeight: 1.6 }}>{digest.neuro.recommendation}</p>

          {digest.neuro.protected_blocks?.length > 0 && (
            <>
              <div className="divider" />
              <p style={{ fontSize: 11, color: '#5a6480', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, marginBottom: 10 }}>
                Защищённые блоки
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 6 }}>
                {digest.neuro.protected_blocks.map((b, i) => (
                  <span key={i} className="tag">⚪ {b}</span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Decision Priorities */}
      {digest.decision && (
        <div className="card">
          <div className="card-title">🎯 Приоритеты дня</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {digest.decision.priorities.map((p, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{
                  width: 26, height: 26, borderRadius: 8, flexShrink: 0,
                  background: i === 0 ? 'linear-gradient(135deg, #7c6bff, #a78bfa)'
                    : i === 1 ? 'rgba(124,107,255,0.3)' : 'rgba(255,255,255,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 800, color: i < 2 ? 'white' : '#a0aec8'
                }}>{i + 1}</div>
                <p style={{ fontSize: 14, color: i === 0 ? '#f8f9ff' : '#c4ccdd', lineHeight: 1.5, flex: 1, paddingTop: 3 }}>{p}</p>
              </div>
            ))}
          </div>
          {digest.decision.recommendation && (
            <>
              <div className="divider" />
              <p style={{ fontSize: 13, color: '#a0aec8', lineHeight: 1.6 }}>
                💡 {digest.decision.recommendation}
              </p>
            </>
          )}
        </div>
      )}

      <button className="btn btn-secondary" onClick={loadDigest} style={{ marginTop: 4 }}>
        🔄 Обновить дайджест
      </button>
    </div>
  )
}
