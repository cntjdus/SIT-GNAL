import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { NotificationsPage } from './pages/NotificationsPage.jsx'
import { useBackend } from './hooks/useBackend.js'
import { useServicePreferences } from './hooks/useServicePreferences.js'
import { SettingsPage } from './pages/SettingsPage.jsx'
import { SeatStatusPage } from './pages/SeatStatusPage.jsx'
import { SystemMonitoringPage } from './pages/SystemMonitoringPage.jsx'
import './App.css'

const homeRoutes = { notifications: '/notifications', details: '/settings/monitoring' }

export default function App() {
  const { snapshot, status, markRead, readError, readPending } = useBackend()
  const seats = snapshot?.seats ?? []
  const seat = seats[0] ?? null
  const monitoring = snapshot?.monitoring ?? null
  const { preferences, togglePreference } = useServicePreferences()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const notice = status === 'loading' ? '서버 데이터를 불러오는 중이에요.' : status === 'offline'
    ? snapshot ? '서버 연결이 끊겼어요. 마지막으로 받은 데이터를 표시하고 있어요.' : '서버에 연결하지 못했어요. 다시 연결하는 중이에요.'
    : null

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout notice={notice} />}>
          <Route index element={seat ? <HomePage seat={seat} routes={homeRoutes} /> : <main className="backend-notice"><h1>좌석 현황</h1>{status === 'live' && <p>등록된 좌석이 없어요.</p>}</main>} />
          <Route path="seats" element={<SeatStatusPage seats={seats} detailsHref={homeRoutes.details} />} />
          <Route
            path="notifications"
            element={<NotificationsPage notifications={snapshot?.notifications ?? []} referenceTime={now} onRead={markRead} canRead={status === 'live' && !readPending} loaded={snapshot !== null} readError={readError} />}
          />
          <Route
            path="settings"
            element={<SettingsPage seat={seat} preferences={preferences} onPreferenceChange={togglePreference} />}
          />
          <Route path="settings/monitoring" element={<SystemMonitoringPage monitoring={monitoring} />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
