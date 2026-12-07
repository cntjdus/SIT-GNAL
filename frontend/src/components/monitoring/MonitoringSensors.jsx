import { useState } from 'react'
import { SensorPlot } from './SensorPlot.jsx'

/** @import { SystemMonitoringData } from '../../types/monitoring.js' */

const ranges = [
  { seconds: 30, label: '30초' },
  { seconds: 60, label: '1분' },
  { seconds: 300, label: '5분' },
]

/** @param {{ data: SystemMonitoringData }} props */
export function MonitoringSensors({ data }) {
  const [sensorId, setSensorId] = useState(data.sensors[0]?.id)
  const [seconds, setSeconds] = useState(60)
  const sensor = data.sensors.find(sensor => sensor.id === sensorId) ?? data.sensors[0]
  const { updatedAt } = data.controller
  const windowStart = Date.parse(updatedAt) - seconds * 1000
  const visibleEvents = data.events.filter(event => Date.parse(event.timestamp) >= windowStart && Date.parse(event.timestamp) <= Date.parse(updatedAt))

  return (
    <>
      <ul className="monitor-sensor-grid">
        {data.sensors.map(sensor => (
          <li className="monitor-sensor" key={sensor.id}>
            <p className="monitor-sensor-name">{sensor.name}</p>
            <p className="monitor-reading">
              <strong>{sensor.history.at(-1)?.value.toFixed(sensor.precision) ?? '—'}</strong>
              <span>{sensor.unit}</span>
            </p>
            <SensorPlot sensor={sensor} updatedAt={updatedAt} seconds={20} compact />
            <p className="monitor-threshold">임계값 {sensor.threshold}{sensor.showThresholdUnit && ` ${sensor.unit}`}</p>
          </li>
        ))}
      </ul>
      {sensor && (
        <section className="monitor-section monitor-chart" aria-labelledby="monitor-graph-title">
          <h2 id="monitor-graph-title">센서 그래프</h2>
          <div className="monitor-segments" role="group" aria-label="그래프 센서">
            {data.sensors.map(item => (
              <button type="button" key={item.id} aria-pressed={sensor.id === item.id} onClick={() => setSensorId(item.id)}>{item.name}</button>
            ))}
          </div>
          <SensorPlot sensor={sensor} updatedAt={updatedAt} seconds={seconds} events={visibleEvents} />
          <ul className="monitor-chart-labels">
            <li>점선: 임계값 {sensor.threshold}{sensor.showThresholdUnit && ` ${sensor.unit}`}</li>
            {visibleEvents.map(event => <li key={event.type} data-tone={event.tone}>{event.label}</li>)}
            <li>지금</li>
          </ul>
          <div className="monitor-ranges" role="group" aria-label="그래프 시간 범위">
            {ranges.map(range => (
              <button type="button" key={range.seconds} aria-pressed={seconds === range.seconds} onClick={() => setSeconds(range.seconds)}>{range.label}</button>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
