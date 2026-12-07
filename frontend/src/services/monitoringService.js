import { demoBrightness, demoController, demoCycles, demoInterval, demoOccupancyTime, demoSensors, demoSnapshotTime } from '../data/mockMonitoringData.js'
import { requestLabels } from '../types/seat.js'

/** @import { SeatStatus } from '../types/seat.js' */
/** @import { MonitoringEvent, MonitoringSeatDetails, MonitoringTelemetry } from '../types/monitoring.js' */

const historyLimit = 300_000 / demoInterval + 1

/** @returns {MonitoringTelemetry} */
export function getInitialMonitoringData() {
  return {
    controller: { name: demoController, updatedAt: new Date(demoSnapshotTime).toISOString() },
    sensors: demoSensors.map(({ historyValues, ...sensor }) => {
      const baseline = historyValues.slice(0, 8)
      const preceding = Array.from({ length: historyLimit - historyValues.length }, (_, index) => baseline[index % baseline.length])
      return {
        ...sensor,
        history: [...preceding, ...historyValues].map((value, index) => ({
          value,
          timestamp: new Date(demoSnapshotTime - (historyLimit - 1 - index) * demoInterval).toISOString(),
        })),
      }
    }),
    isDemo: true,
  }
}

/** @param {MonitoringTelemetry} data @returns {MonitoringTelemetry} */
export function getNextMonitoringData(data) {
  const previous = Date.parse(data.controller.updatedAt)
  const cycleIndex = (previous - demoSnapshotTime) / demoInterval
  const updatedAt = new Date(previous + demoInterval).toISOString()

  return {
    ...data,
    controller: { ...data.controller, updatedAt },
    sensors: data.sensors.map(sensor => {
      const cycle = demoCycles[sensor.id]
      return {
        ...sensor,
        history: [...sensor.history.slice(1 - historyLimit), { timestamp: updatedAt, value: cycle[cycleIndex % cycle.length] }],
      }
    }),
  }
}

/** @param {SeatStatus} seat @returns {MonitoringSeatDetails} */
export function getMonitoringSeatDetails(seat) {
  /** @type {MonitoringEvent[]} */
  const events = []
  if (seat.occupancy === 'occupied') {
    events.push({ type: 'occupancy', timestamp: demoOccupancyTime, label: '착석 감지' })
  }
  if (seat.priorityRequest !== 'none' && seat.requestedAt) {
    events.push({
      type: 'request',
      timestamp: seat.requestedAt,
      label: `${requestLabels[seat.priorityRequest]} 요청`,
      tone: seat.priorityRequest === 'pregnant' ? 'pink' : 'yellow',
    })
  }

  return {
    seat,
    detections: { light: seat.occupancy, combined: seat.occupancy },
    output: { brightness: seat.ledMode === 'breathing' ? demoBrightness : 0 },
    currentState: seat.priorityRequest === 'none' ? 'IDLE' :
      seat.occupancy === 'available' ? 'AVAILABLE' :
      seat.occupancy === 'occupied' ? 'REQUEST_WAITING' : null,
    events,
  }
}
