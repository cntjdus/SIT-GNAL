import pinkDot from '../../assets/monitoring/pink-dot.svg'

/** @import { SystemMonitoringData } from '../../types/monitoring.js' */
/** @import { OccupancyStatus } from '../../types/seat.js' */
import { ledModeLabels } from '../../types/seat.js'

const modes = [
  { id: 'IDLE', description: '요청이 없는 평상시' },
  { id: 'REQUEST_WAITING', description: '착석 상태에서 요청이 발생함' },
  { id: 'AVAILABLE', description: '요청 중 좌석이 비어 있음' },
]

/** @type {Record<OccupancyStatus, string>} */
const occupancyLabels = { occupied: '착석', available: '비어 있음', unknown: '—' }

/** @param {{ data: SystemMonitoringData }} props */
export function MonitoringDetails({ data }) {
  const { seat } = data
  const hasSignal = Boolean(seat.ledMode)
  const tone = seat.priorityRequest === 'pregnant' ? 'pink' : seat.priorityRequest === 'elderly' ? 'yellow' : undefined
  const activeTone = hasSignal ? tone : undefined
  const detections = [
    { label: '조도센서 기반', occupancy: data.detections.light },
    { label: '복합 센서 기반', occupancy: data.detections.combined },
    { label: '최종 시스템 판단', occupancy: seat.occupancy, final: true },
  ]

  return (
    <>
      <section className="monitor-section" aria-labelledby="monitor-occupancy-title">
        <h2 id="monitor-occupancy-title">착석 판단</h2>
        <dl className="monitor-rows">
          {detections.map(({ label, occupancy, final }) => (
            <div key={label} className={final ? 'monitor-final' : undefined}><dt>{label}</dt><dd>{occupancyLabels[occupancy]}</dd></div>
          ))}
        </dl>
      </section>
      <section className="monitor-section" aria-labelledby="monitor-output-title">
        <h2 id="monitor-output-title">출력 장치</h2>
        <dl className="monitor-rows">
          <div>
            <dt>LED 색상</dt>
            <dd className="monitor-output-value">
              {activeTone === 'pink' && <img src={pinkDot} alt="" />}
              {activeTone === 'yellow' && <span className="monitor-yellow-dot" aria-hidden="true" />}
              {activeTone === 'pink' ? '핑크' : activeTone === 'yellow' ? '노랑' : '—'}
            </dd>
          </div>
          <div><dt>작동 모드</dt><dd>{seat.ledMode ? ledModeLabels[seat.ledMode] : '—'}</dd></div>
          <div><dt>진동 모터</dt><dd>{seat.vibrationActive ? '작동 중' : seat.vibrationActive === false ? '대기 중' : '—'}</dd></div>
          <div>
            <dt>LED 밝기</dt>
            <dd className="monitor-output-value" data-tone={activeTone}>
              <meter aria-label="LED 밝기" min={0} max={100} value={data.output.brightness} />
              {data.output.brightness}%
            </dd>
          </div>
        </dl>
      </section>
      <section className="monitor-section monitor-fsm" aria-labelledby="monitor-fsm-title">
        <h2 id="monitor-fsm-title">FSM 상태</h2>
        <ul>
          {modes.map(mode => (
            <li key={mode.id} aria-current={mode.id === data.currentState ? 'true' : undefined}>
              <div><p className="monitor-state-name">{mode.id}</p><p className="monitor-state-description">{mode.description}</p></div>
              {mode.id === data.currentState && <span className="pill">현재</span>}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
