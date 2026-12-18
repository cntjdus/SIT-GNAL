/** @import { OccupancyStatus, SeatStatus } from './seat.js' */

/** @typedef {'light' | 'distance'} SensorId */
/** @typedef {'IDLE' | 'REQUEST_WAITING' | 'AVAILABLE'} MonitoringState */
/** @typedef {{ timestamp: string, value: number }} SensorReading */
/** @typedef {{ type: 'occupancy' | 'request', timestamp: string, label: string, tone?: 'pink' | 'yellow' }} MonitoringEvent */

/**
 * @typedef {object} MonitoringSensor
 * @property {SensorId} id
 * @property {string} name
 * @property {string} unit
 * @property {number} precision
 * @property {number} threshold
 * @property {boolean} showThresholdUnit
 * @property {[number, number]} chartDomain
 * @property {SensorReading[]} history
 */

/**
 * @typedef {object} MonitoringTelemetry
 * @property {{ name: string, updatedAt: string | null }} controller
 * @property {MonitoringSensor[]} sensors
 * @property {boolean} isDemo
 */

/**
 * @typedef {object} MonitoringSeatDetails
 * @property {SeatStatus} seat
 * @property {{ light: OccupancyStatus, combined: OccupancyStatus }} detections
 * @property {{ brightness: number }} output
 * @property {MonitoringState | null} currentState
 * @property {MonitoringEvent[]} events
 */

/** @typedef {MonitoringTelemetry & MonitoringSeatDetails} SystemMonitoringData */

export {}
