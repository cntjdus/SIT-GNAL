import { useEffect, useState } from 'react'
import { demoInterval } from '../data/mockMonitoringData.js'
import { getInitialMonitoringData, getMonitoringSeatDetails, getNextMonitoringData } from '../services/monitoringService.js'

/** @import { SeatStatus } from '../types/seat.js' */

/** @param {SeatStatus} seat */
export function useSystemMonitoring(seat) {
  const [data, setData] = useState(getInitialMonitoringData)
  const { connectionStatus } = seat

  useEffect(() => {
    if (connectionStatus !== 'connected') return undefined

    const timer = window.setInterval(() => setData(getNextMonitoringData), demoInterval)
    return () => window.clearInterval(timer)
  }, [connectionStatus])

  return { ...data, ...getMonitoringSeatDetails(seat) }
}
