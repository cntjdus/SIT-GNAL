/** @import { SeatStatus } from './seat.js' */
/** @import { Notification } from './notification.js' */
/** @import { SystemMonitoringData, SensorReading, MonitoringSensor } from './monitoring.js' */

/** @typedef {{ seats: SeatStatus[], monitoring: SystemMonitoringData, notifications: Notification[], serverTime: string }} Snapshot */
/** @typedef {SensorReading & Pick<MonitoringSensor, 'id' | 'chartDomain'>} TelemetryReading */
/** @typedef {Omit<SystemMonitoringData, 'sensors' | 'isDemo'> & { readings: TelemetryReading[] }} Telemetry */
/** @typedef {{ type: 'snapshot', data: Snapshot } | { type: 'seat', data: SeatStatus } | { type: 'notification', data: Notification } | { type: 'telemetry', data: Telemetry }} BackendMessage */
export {}
