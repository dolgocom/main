import { useLocation, useNavigate } from 'react-router-dom'
import { useTelegram } from '../hooks/useTelegram'

const tabs = [
  { path: '/', icon: '🌅', label: 'Дайджест' },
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
      bottom: 0,
      left: 0,
      right: 0,
      background: 'rgba(15,15,26,0.95)',
      backdropFilter: 'blur(20px)',
      borderTop: '1px solid rgba(255,255,255,0.08)',
      display: 'flex',
      padding: '8px 0 max(8px, env(safe-area-inset-bottom))',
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
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              padding: '4px 0',
              background: 'none',
              color: active ? '#6c63ff' : '#64748b',
              transition: 'color 0.15s',
            }}
          >
            <span style={{ fontSize: 22 }}>{tab.icon}</span>
            <span style={{ fontSize: 10, fontWeight: active ? 700 : 400 }}>{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
