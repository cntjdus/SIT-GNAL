import seatIcon from '../../assets/home/menu-seat.svg'
import bellIcon from '../../assets/home/header-bell.svg'
import pregnantIcon from '../../assets/notifications/pregnant-request.svg'
import elderlyIcon from '../../assets/notifications/elderly-request.svg'
import completedIcon from '../../assets/notifications/request-completed.svg'
import connectionIcon from '../../assets/notifications/device-connection.svg'
import unreadDot from '../../assets/notifications/unread-dot.svg'
import { ThemedIcon } from '../common/ThemedIcon.jsx'
import { formatNotificationTime } from '../../data/notificationFeed.js'

/** @import { Notification, NotificationType } from '../../types/notification.js' */

/** @type {Record<NotificationType, string>} */
const icons = {
  seat_occupied: seatIcon,
  seat_available: seatIcon,
  elderly_request: elderlyIcon,
  pregnant_request: pregnantIcon,
  request_completed: completedIcon,
  device_connected: connectionIcon,
  device_disconnected: connectionIcon,
  system: bellIcon,
}

/** @param {{ notification: Notification, referenceTime: Date, onRead: (id: string) => void, canRead: boolean }} props */
export function NotificationItem({ notification, referenceTime, onRead, canRead }) {
  const { id, type, title, message, createdAt, isRead } = notification

  return (
    <li>
      <button
        type="button"
        className="notification-item"
        aria-disabled={isRead || !canRead}
        onClick={isRead || !canRead ? undefined : () => onRead(id)}
      >
        <span className="notification-icon" data-type={type}>
          <ThemedIcon className="notification-glyph" src={icons[type]} />
          {!isRead && <img className="notification-unread-dot" src={unreadDot} alt="" />}
        </span>
        <span className="notification-copy">
          <span className="notification-item-heading">
            <span className="notification-title">
              {!isRead && <span className="visually-hidden">읽지 않음. </span>}
              {title}
            </span>
            <time dateTime={createdAt}>{formatNotificationTime(createdAt, referenceTime)}</time>
          </span>
          <span className="notification-message">{message}</span>
        </span>
      </button>
    </li>
  )
}
