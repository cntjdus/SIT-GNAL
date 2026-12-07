import { useState } from 'react'
import { NotificationItem } from '../components/notifications/NotificationItem.jsx'
import { groupNotifications } from '../data/notificationFeed.js'
import './NotificationsPage.css'

/** @import { Notification, NotificationFilter } from '../types/notification.js' */

const filters = /** @type {const} */ ([
  { id: 'all', label: '전체' },
  { id: 'seat', label: '좌석 상태' },
  { id: 'request', label: '요청 상태' },
])

/** @param {{ notifications: Notification[], referenceTime: Date, onRead: (id: string) => void }} props */
export function NotificationsPage({ notifications, referenceTime, onRead }) {
  const [filter, setFilter] = useState(/** @type {NotificationFilter} */ ('all'))
  const unreadCount = notifications.filter(notification => !notification.isRead).length
  const groups = groupNotifications(notifications, filter, referenceTime)

  return (
    <main className="notifications-page">
      <header className="notifications-heading">
        <h1>알림</h1>
        <p>좌석과 요청 상태의 변경 기록이에요.</p>
      </header>
      <div className="notification-filters" role="group" aria-label="알림 유형">
        {filters.map(({ id, label }) => (
          <button type="button" key={id} aria-pressed={id === filter} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>
      <p className="visually-hidden" role="status">읽지 않은 알림 {unreadCount}개</p>
      {groups.map(({ label, items }) => (
        <section key={label} aria-label={label}>
          <h2 className="notification-day">{label}</h2>
          <ul>
            {items.map(notification => (
              <NotificationItem key={notification.id} notification={notification} referenceTime={referenceTime} onRead={onRead} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
