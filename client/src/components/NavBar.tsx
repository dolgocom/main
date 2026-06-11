import { useLocation, useNavigate } from 'react-router-dom'
import { useTelegram } from '../hooks/useTelegram'

const tabs = [
  { path: '/', icon: '🌿', label: 'Дайджест' },
  { path: '/checklist', icon: '✅', label: 'Чеклист' },
  { path: '/decision', icon: '🧠', label: 'Решения' },
  { path: '/settings', icon: '⚙️', label: 'Настройки' },
]

export default function NavBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { haptic } = useTelegram()

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0, left: 0, right: 0,
      background: 'rgba(8,13,9,0.94)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      borderTop: '1px solid rgba(255,255,255,0.06)',
      display: 'flex',
      paddingBottom: 'calc(max(12px, env(safe-area-inset-bottom)))',
      paddingTop: 10,
      zIndex: 100,
    }}>
      {tabs.map(tab => {
        const active = location.pathname === tab.path
        return (
          <button
            key={tab.path}
            onClick={() => { haptic(); navigate(tab.path) }}
            style={{
              flex: 1,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 4,
              padding: '2px 0 4px',
              background: 'none',
              color: active ? '#34d399' : '#3a4d40',
              transition: 'color 0.15s',
              position: 'relative',
            }}
          >
            {active && (
              <span style={{
                position: 'absolute', top: -10, left: '50%',
                transform: 'translateX(-50%)',
                width: 28, height: 3, borderRadius: 2,
                background: 'linear-gradient(90deg, #1db96a, #34d399)',
              }} />
            )}
            <span style={{ fontSize: 22, lineHeight: 1 }}>{tab.icon}</span>
            <span style={{ fontSize: 10, fontWeight: active ? 700 : 400, letterSpacing: 0.3 }}>
              {tab.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
