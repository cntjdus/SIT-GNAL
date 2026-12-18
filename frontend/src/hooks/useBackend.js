import { useCallback, useEffect, useRef, useState } from 'react'
import { requestJson, socketUrl } from '../services/apiClient.js'
import { applyMessage, parseMessage } from '../services/backendFeed.js'

/** @import { Snapshot } from '../types/backend.js' */
/** @import { Notification } from '../types/notification.js' */

export function useBackend() {
  const [snapshot, setSnapshot] = useState(/** @type {Snapshot | null} */ (null))
  const [status, setStatus] = useState(/** @type {'loading' | 'live' | 'offline'} */ ('loading'))
  const [readError, setReadError] = useState(false)
  const [readPending, setReadPending] = useState(false)
  const pending = useRef(false)

  useEffect(() => {
    /** @type {WebSocket | undefined} */
    let socket
    let retry = 0
    let handshake = 0
    let disposed = false

    function connect() {
      const connection = new WebSocket(socketUrl('/ws'))
      socket = connection
      let hasSnapshot = false
      handshake = window.setTimeout(() => connection.close(), 8000)
      connection.onmessage = event => {
        if (disposed || typeof event.data !== 'string') return
        const message = parseMessage(event.data)
        if (!message || (!hasSnapshot && message.type !== 'snapshot')) return
        if (message.type === 'snapshot') {
          hasSnapshot = true
          window.clearTimeout(handshake)
          setStatus('live')
        }
        setSnapshot(current => applyMessage(current, message))
      }
      connection.onclose = () => {
        window.clearTimeout(handshake)
        if (disposed) return
        setStatus('offline')
        retry = window.setTimeout(connect, 2500)
      }
    }

    retry = window.setTimeout(connect, 0)
    return () => {
      disposed = true
      window.clearTimeout(retry)
      window.clearTimeout(handshake)
      if (socket) {
        socket.onclose = null
        socket.onmessage = null
        // StrictMode can dispose the effect before the handshake completes.
        if (socket.readyState === WebSocket.CONNECTING) socket.onopen = () => socket?.close()
        else socket.close()
      }
    }
  }, [])

  const markRead = useCallback(async (/** @type {string | undefined} */ id) => {
    if (status !== 'live' || pending.current) return
    pending.current = true
    setReadPending(true)
    setReadError(false)
    try {
      if (id !== undefined) {
        /** @type {Notification} */
        const item = await requestJson(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' })
        setSnapshot(current => current && ({
          ...current,
          notifications: current.notifications.map(notification =>
            notification.id === item.id && notification.createdAt === item.createdAt ? item : notification),
        }))
      } else {
        await requestJson('/api/notifications/read-all', { method: 'POST' })
        /** @type {Notification[]} */
        const items = await requestJson('/api/notifications', { method: 'GET' })
        setSnapshot(current => {
          if (!current) return current
          const read = new Set(items.filter(item => item.isRead).map(item => `${item.id}:${item.createdAt}`))
          return { ...current, notifications: current.notifications.map(item =>
            read.has(`${item.id}:${item.createdAt}`) ? { ...item, isRead: true } : item) }
        })
      }
    } catch {
      setReadError(true)
    } finally {
      pending.current = false
      setReadPending(false)
    }
  }, [status])

  return { snapshot, status, markRead, readError, readPending }
}
