/** @import { BackendMessage, Snapshot } from '../types/backend.js' */

/** @param {string} raw @returns {BackendMessage | null} */
export function parseMessage(raw) {
  try {
    const message = JSON.parse(raw)
    const data = message?.data
    if (!data || typeof data !== 'object') return null
    switch (message.type) {
      case 'snapshot':
        return Array.isArray(data.seats) && Array.isArray(data.notifications) &&
          Array.isArray(data.monitoring?.sensors) && data.monitoring?.controller ? message : null
      case 'seat': return typeof data.id === 'string' ? message : null
      case 'notification': return typeof data.id === 'string' ? message : null
      case 'telemetry': return data.controller && data.seat && Array.isArray(data.readings) ? message : null
      default: return null
    }
  } catch {
    return null
  }
}

/** @param {Snapshot | null} current @param {BackendMessage} message @returns {Snapshot | null} */
export function applyMessage(current, message) {
  if (message.type === 'snapshot') return message.data
  if (!current) return current
  if (message.type === 'notification') {
    const notification = message.data
    const previous = current.notifications.find(item => item.id === notification.id && item.createdAt === notification.createdAt)
    return { ...current, notifications: [
      previous?.isRead ? previous : notification,
      ...current.notifications.filter(item => item.id !== notification.id),
    ] }
  }

  const seat = message.type === 'seat' ? message.data : message.data.seat
  const seats = current.seats.some(item => item.id === seat.id)
    ? current.seats.map(item => item.id === seat.id ? seat : item)
    : [...current.seats, seat]
  if (message.type === 'seat') {
    const monitoring = current.monitoring.seat.id === seat.id ? { ...current.monitoring, seat } : current.monitoring
    return { ...current, seats, monitoring }
  }

  const { readings, ...telemetry } = message.data
  const sensors = current.monitoring.sensors.map(sensor => {
    const reading = readings.find(item => item.id === sensor.id)
    if (!reading) return sensor
    const { timestamp, value, chartDomain } = reading
    const oldest = Date.parse(timestamp) - 300_000
    return {
      ...sensor,
      chartDomain,
      history: [...sensor.history.filter(item => Date.parse(item.timestamp) >= oldest && item.timestamp < timestamp),
        { timestamp, value }].slice(-1501),
    }
  })
  return { ...current, seats, monitoring: { ...current.monitoring, ...telemetry, sensors } }
}
