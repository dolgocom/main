import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import { useTelegram } from './hooks/useTelegram'
import NavBar from './components/NavBar'
import Dashboard from './pages/Dashboard'
import MorningChecklist from './pages/MorningChecklist'
import DecisionSupport from './pages/DecisionSupport'
import Settings from './pages/Settings'

export default function App() {
  const { ready } = useTelegram()

  useEffect(() => {
    ready()
  }, [])

  return (
    <BrowserRouter>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/checklist" element={<MorningChecklist />} />
          <Route path="/decision" element={<DecisionSupport />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
        <NavBar />
      </div>
    </BrowserRouter>
  )
}
