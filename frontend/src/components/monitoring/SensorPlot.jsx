/** @import { MonitoringEvent, MonitoringSensor } from '../../types/monitoring.js' */
/** @typedef {{ x: number, y: number }} Point */

/** @param {Point[]} points */
function smoothPath(points) {
  return points.map((point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const start = points[index - 1]
    const previous = points[index - 2] ?? start
    const next = points[index + 1] ?? point
    return `C ${start.x + (point.x - previous.x) / 6} ${start.y + (point.y - previous.y) / 6}, ${point.x - (next.x - start.x) / 6} ${point.y - (next.y - start.y) / 6}, ${point.x} ${point.y}`
  }).join(' ')
}

/** @param {{ sensor: MonitoringSensor, updatedAt: string, seconds: number, events?: MonitoringEvent[], compact?: boolean }} props */
export function SensorPlot({ sensor, updatedAt, seconds, events = [], compact = false }) {
  const width = compact ? 139 : 350
  const height = compact ? 44 : 130
  const end = Date.parse(updatedAt)
  const start = end - seconds * 1000
  const readings = sensor.history.filter(reading => Date.parse(reading.timestamp) >= start && Date.parse(reading.timestamp) <= end)
  const [min, max] = sensor.chartDomain
  const x = /** @param {string} timestamp */ timestamp => (Date.parse(timestamp) - start) * width / (end - start)
  const y = /** @param {number} value */ value => compact
    ? 16 + (sensor.threshold - value) * 80 / (max - min)
    : 10 + (max - value) * 112 / (max - min)
  const points = readings.map(reading => ({ x: x(reading.timestamp), y: y(reading.value) }))
  const thresholdY = y(sensor.threshold)
  const visibleEvents = events.filter(event => x(event.timestamp) >= 0 && x(event.timestamp) <= width)

  return (
    <svg className={compact ? 'monitor-sparkline' : 'monitor-plot'} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none"
      role={compact ? undefined : 'img'} aria-hidden={compact || undefined}
      aria-label={compact ? undefined : `${sensor.name} 최근 ${seconds}초, 임계값 ${sensor.threshold} ${sensor.unit}`}>
      {!compact && <path className="plot-grid" d={`M 0 10 H ${width} M 0 122 H ${width}`} />}
      <path className="plot-threshold" d={`M 0 ${thresholdY} H ${width}`} />
      {visibleEvents.filter(event => event.type === 'occupancy').map(event => (
        <path key={event.timestamp} className="plot-event" d={`M ${x(event.timestamp)} 10 V 122`} />
      ))}
      <path className="plot-reading" d={smoothPath(points)} />
      {visibleEvents.filter(event => event.type === 'request').map(event => {
        const index = points.findIndex(point => point.x >= x(event.timestamp))
        const after = points[index]
        const before = points[index - 1] ?? after
        if (!after) return null
        const fraction = after.x === before.x ? 0 : (x(event.timestamp) - before.x) / (after.x - before.x)
        return <circle key={event.timestamp} className="plot-request" data-tone={event.tone} cx={x(event.timestamp)}
          cy={before.y + (after.y - before.y) * fraction} r="5" />
      })}
    </svg>
  )
}
