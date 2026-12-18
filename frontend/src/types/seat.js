/** @typedef {'available' | 'occupied' | 'unknown'} OccupancyStatus */
/** @typedef {'none' | 'elderly' | 'pregnant'} PriorityRequestType */
/** @typedef {'connected' | 'disconnected' | 'connecting'} ConnectionStatus */

/**
 * @typedef {object} SeatStatus
 * @property {string} id
 * @property {OccupancyStatus} occupancy
 * @property {PriorityRequestType} priorityRequest
 * @property {ConnectionStatus} connectionStatus
 * @property {'breathing' | 'solid' | null} ledMode  breathing: 착석 중 점멸, solid: 공석 점등
 * @property {boolean | null} vibrationActive
 * @property {string | null} requestedAt ISO 8601 timestamp
 * @property {string | null} updatedAt ISO 8601 timestamp
 * @property {boolean} isDemo
 */

/** @type {Record<PriorityRequestType, string>} */
export const requestLabels = { none: '—', elderly: '노약자', pregnant: '임산부' }

/** @typedef {'pink' | 'yellow'} SignalTone */

/** LED가 켜져 있으면 그 색을, 꺼져 있으면 null을 돌려준다. @param {SeatStatus} seat @returns {SignalTone | null} */
export function signalTone(seat) {
  if (seat.connectionStatus !== 'connected' || !seat.ledMode) return null
  return seat.priorityRequest === 'pregnant' ? 'pink' : seat.priorityRequest === 'elderly' ? 'yellow' : null
}

/** @type {Record<SignalTone, string>} */
export const toneLabels = { pink: '핑크색', yellow: '노란색' }

/** @type {Record<'breathing' | 'solid', string>} */
export const ledModeLabels = { breathing: '호흡형 점멸', solid: '점등' }
