/** @import { Notification, NotificationFilter, NotificationType } from '../types/notification.js' */

/** @type {Record<NotificationType, Exclude<NotificationFilter, 'all'> | null>} */
const categories = {
  seat_occupied: 'seat',
  seat_available: 'seat',
  elderly_request: 'request',
  pregnant_request: 'request',
  request_completed: 'request',
  device_connected: 'seat',
  device_disconnected: 'seat',
  system: null,
}

const dayFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric',
})
const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

/**
 * @param {Notification[]} notifications
 * @param {NotificationFilter} filter
 * @param {Date} referenceTime
 */
export function groupNotifications(notifications, filter, referenceTime) {
  const today = dayFormat.format(referenceTime)
  const yesterday = dayFormat.format(referenceTime.getTime() - 24 * 60 * 60 * 1000)
  const sorted = notifications
    .filter(notification => filter === 'all' || categories[notification.type] === filter)
    .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))

  /** @type {Map<string, { label: string, items: Notification[] }>} */
  const groups = new Map()

  for (const notification of sorted) {
    const date = dayFormat.format(new Date(notification.createdAt))
    if (!groups.has(date)) {
      groups.set(date, { label: date === today ? '오늘' : date === yesterday ? '어제' : date, items: [] })
    }
    groups.get(date)?.items.push(notification)
  }

  return Array.from(groups.values())
}

/** @param {string} createdAt @param {Date} referenceTime */
export function formatNotificationTime(createdAt, referenceTime) {
  const date = new Date(createdAt)
  const elapsed = referenceTime.getTime() - date.getTime()
  return elapsed >= 0 && elapsed < 60_000 ? '방금 전' : timeFormat.format(date)
}
