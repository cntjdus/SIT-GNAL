import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout.jsx'
import { mockNotificationReferenceTime } from './data/mockNotificationData.js'
import { HomePage } from './pages/HomePage.jsx'
import { NotificationsPage } from './pages/NotificationsPage.jsx'
import { useBackend } from './hooks/useBackend.js'
import { useServicePreferences } from './hooks/useServicePreferences.js'
import { SettingsPage } from './pages/SettingsPage.jsx'
import { SeatStatusPage } from './pages/SeatStatusPage.jsx'
import { SystemMonitoringPage } from './pages/SystemMonitoringPage.jsx'
import './App.css'

const homeRoutes = { seats: '/seats', notifications: '/notifications', details: '/settings/monitoring' }

export default function App() {
  const { seat, monitoring, notifications, live, markNotificationRead } = useBackend()
  const { preferences, togglePreference } = useServicePreferences()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  // 백엔드에 연결되면 현재 시각 기준, 목업일 때는 목업 기준 시각으로 알림 시간을 표시한다.
  const referenceTime = live ? now : mockNotificationReferenceTime

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage seat={seat} routes={homeRoutes} />} />
          <Route path="seats" element={<SeatStatusPage seats={[seat]} detailsHref={homeRoutes.details} />} />
          <Route
            path="notifications"
            element={<NotificationsPage notifications={notifications} referenceTime={referenceTime} onRead={markNotificationRead} />}
          />
          <Route
            path="settings"
            element={<SettingsPage seat={seat} preferences={preferences} onPreferenceChange={togglePreference} />}
          />
          <Route path="settings/monitoring" element={<SystemMonitoringPage seat={seat} monitoring={monitoring} />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
