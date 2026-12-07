/** @import { MonitoringSensor, SensorId } from '../types/monitoring.js' */

export const demoInterval = 2000
export const demoSnapshotTime = Date.parse('2026-12-08T16:42:19.500+09:00')
export const demoOccupancyTime = new Date(demoSnapshotTime - 38_000).toISOString()
export const demoController = 'Arduino Mega'
export const demoBrightness = 72

/** @type {(Omit<MonitoringSensor, 'history'> & { historyValues: number[] })[]} */
export const demoSensors = [
  {
    id: 'light', name: '조도센서', unit: 'ADC', precision: 0, threshold: 180,
    showThresholdUnit: false, chartDomain: [108, 310],
    historyValues: [282, 284, 283, 282, 281, 282, 285, 289, 286, 270, 218, 176, 151, 143, 140, 140, 141, 143, 145, 147, 145, 139, 143, 149, 145, 136, 133, 141, 151, 147, 142],
  },
  {
    id: 'distance', name: '거리센서', unit: 'cm', precision: 1, threshold: 20,
    showThresholdUnit: true, chartDomain: [6, 45],
    historyValues: [38, 38.2, 38, 37.8, 38.1, 37.8, 38.4, 39, 38.8, 37, 29, 20, 15, 12.8, 12.4, 12.2, 12.5, 12.7, 12.9, 12.7, 12.3, 12.6, 13.3, 12.8, 11.8, 12.5, 14.6, 14.2, 12.1, 11.8, 12.4],
  },
]

/** @type {Record<SensorId, number[]>} */
export const demoCycles = {
  light: [143, 145, 146, 144, 141, 139, 140, 142],
  distance: [12.6, 12.8, 12.7, 12.5, 12.3, 12.1, 12.2, 12.4],
}
