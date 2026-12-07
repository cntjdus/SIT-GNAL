/** @typedef {'seat_occupied' | 'seat_available' | 'elderly_request' | 'pregnant_request' | 'request_completed' | 'device_connected' | 'device_disconnected' | 'system'} NotificationType */
/** @typedef {'all' | 'seat' | 'request'} NotificationFilter */

/**
 * @typedef {object} Notification
 * @property {string} id
 * @property {NotificationType} type
 * @property {string} title
 * @property {string} message
 * @property {string} createdAt ISO 8601 timestamp
 * @property {boolean} isRead
 * @property {string} [seatId]
 */

export {}
