/** @typedef {'available' | 'occupied' | 'unknown'} OccupancyStatus */
/** @typedef {'none' | 'elderly' | 'pregnant'} PriorityRequestType */
/** @typedef {'connected' | 'disconnected' | 'connecting'} ConnectionStatus */

/**
 * @typedef {object} SeatStatus
 * @property {string} id
 * @property {OccupancyStatus} occupancy
 * @property {PriorityRequestType} priorityRequest
 * @property {ConnectionStatus} connectionStatus
 * @property {'breathing' | null} ledMode
 * @property {boolean | null} vibrationActive
 * @property {string | null} requestedAt ISO 8601 timestamp
 * @property {string | null} updatedAt ISO 8601 timestamp
 * @property {boolean} isDemo
 */

/** @type {Record<PriorityRequestType, string>} */
export const requestLabels = { none: '—', elderly: '노약자', pregnant: '임산부' }

/** @param {SeatStatus} seat */
export function hasPinkSignal(seat) {
  return seat.priorityRequest === 'pregnant' && seat.ledMode === 'breathing'
}
