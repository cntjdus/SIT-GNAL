import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout.jsx'
import { mockNotificationData, mockNotificationReferenceTime } from './data/mockNotificationData.js'
import { mockSeatData } from './data/mockSeatData.js'
import { HomePage } from './pages/HomePage.jsx'
import { NotificationsPage } from './pages/NotificationsPage.jsx'
import { useServicePreferences } from './hooks/useServicePreferences.js'
import { SettingsPage } from './pages/SettingsPage.jsx'
import { SeatStatusPage } from './pages/SeatStatusPage.jsx'
import { SystemMonitoringPage } from './pages/SystemMonitoringPage.jsx'
import './App.css'

const seats = [mockSeatData]

export default function App() {
  const [notifications, setNotifications] = useState(mockNotificationData)
  const { preferences, togglePreference } = useServicePreferences()

  /** @param {string} id */
  function markNotificationRead(id) {
    setNotifications(current => current.map(notification =>
      notification.id === id && !notification.isRead ? { ...notification, isRead: true } : notification,
    ))
  }


  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage seat={mockSeatData} routes={{ seats: '/seats', notifications: '/notifications' }} />} />
          <Route path="seats" element={<SeatStatusPage seats={seats} />} />
          <Route
            path="notifications"
            element={<NotificationsPage notifications={notifications} referenceTime={mockNotificationReferenceTime} onRead={markNotificationRead} />}
          />
          <Route
            path="settings"
            element={<SettingsPage seat={mockSeatData} preferences={preferences} onPreferenceChange={togglePreference} />}
          />
          <Route path="settings/monitoring" element={<SystemMonitoringPage seat={mockSeatData} />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
