import { useEffect, useState } from 'react'
import { demoInterval } from '../data/mockMonitoringData.js'
import { getInitialMonitoringData, getMonitoringSeatDetails, getNextMonitoringData } from '../services/monitoringService.js'

/** @import { SeatStatus } from '../types/seat.js' */

/** @import { SystemMonitoringData } from '../types/monitoring.js' */

/**
 * 백엔드 데이터(live)가 있으면 그대로 쓰고, 없으면 데모 데이터를 만든다.
 * @param {SeatStatus} seat
 * @param {SystemMonitoringData | null} [live]
 * @returns {SystemMonitoringData}
 */
export function useSystemMonitoring(seat, live = null) {
  const [data, setData] = useState(getInitialMonitoringData)
  const { connectionStatus } = seat

  useEffect(() => {
    if (live || connectionStatus !== 'connected') return undefined

    const timer = window.setInterval(() => setData(getNextMonitoringData), demoInterval)
    return () => window.clearInterval(timer)
  }, [connectionStatus, live])

  if (live) return { ...live, seat }
  return { ...data, ...getMonitoringSeatDetails(seat) }
}
