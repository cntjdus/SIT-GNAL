import { useCallback, useEffect, useRef, useState } from 'react'
import { mockNotificationData } from '../data/mockNotificationData.js'
import { mockSeatData } from '../data/mockSeatData.js'

/** @import { SeatStatus } from '../types/seat.js' */
/** @import { Notification } from '../types/notification.js' */
/** @import { SystemMonitoringData } from '../types/monitoring.js' */

const historyLimit = 301
const retryDelay = 2000

function socketUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/ws`
}

/**
 * 백엔드(/ws)에서 좌석·모니터링·알림을 실시간으로 받는다.
 * 백엔드에 한 번도 연결하지 못하면 기존 목업 데이터를 그대로 보여 준다.
 */
export function useBackend() {
  const [seat, setSeat] = useState(/** @type {SeatStatus} */ (mockSeatData))
  const [monitoring, setMonitoring] = useState(/** @type {SystemMonitoringData | null} */ (null))
  const [notifications, setNotifications] = useState(/** @type {Notification[]} */ (mockNotificationData))
  const [live, setLive] = useState(false)
  const everConnected = useRef(false)

  useEffect(() => {
    /** @type {WebSocket | undefined} */
    let socket
    /** @type {number | undefined} */
    let timer
    let closed = false

    /** @param {{ type: string, data: any }} message */
    function handle({ type, data }) {
      if (type === 'snapshot') {
        everConnected.current = true
        setLive(true)
        setSeat(data.seats[0])
        setMonitoring(data.monitoring)
        setNotifications(data.notifications)
      } else if (type === 'seat') {
        setSeat(data)
      } else if (type === 'notification') {
        setNotifications(current => [data, ...current.filter(item => item.id !== data.id)])
      } else if (type === 'telemetry') {
        setSeat(data.seat)
        setMonitoring(current => current && {
          ...current,
          controller: data.controller,
          seat: data.seat,
          detections: data.detections,
          output: data.output,
          currentState: data.currentState,
          events: data.events,
          sensors: current.sensors.map(sensor => {
            const reading = data.readings.find((/** @type {{ id: string }} */ item) => item.id === sensor.id)
            if (!reading) return sensor
            return {
              ...sensor,
              chartDomain: reading.chartDomain,
              history: [...sensor.history, { timestamp: reading.timestamp, value: reading.value }].slice(-historyLimit),
            }
          }),
        })
      }
    }

    function connect() {
      socket = new WebSocket(socketUrl())
      socket.onmessage = event => handle(JSON.parse(event.data))
      socket.onclose = () => {
        if (closed) return
        if (everConnected.current) {
          // 서버와 끊기면 좌석도 연결 끊김으로 표시한다.
          setSeat(current => ({ ...current, connectionStatus: 'disconnected' }))
        }
        timer = window.setTimeout(connect, retryDelay)
      }
    }

    connect()
    return () => {
      closed = true
      window.clearTimeout(timer)
      socket?.close()
    }
  }, [])

  const markNotificationRead = useCallback((/** @type {string} */ id) => {
    setNotifications(current => current.map(item => item.id === id && !item.isRead ? { ...item, isRead: true } : item))
    if (everConnected.current) {
      fetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }).catch(() => {})
    }
  }, [])

  return { seat, monitoring, notifications, live, markNotificationRead }
}
