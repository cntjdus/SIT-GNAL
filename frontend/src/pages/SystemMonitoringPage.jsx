import { Link } from 'react-router-dom'
import back from '../assets/monitoring/back.svg'
import controller from '../assets/monitoring/controller.svg'
import controllerDot from '../assets/monitoring/controller-dot.svg'
import connectionDot from '../assets/home/connection-dot.svg'
import { ThemedIcon } from '../components/common/ThemedIcon.jsx'
import { MonitoringDetails } from '../components/monitoring/MonitoringDetails.jsx'
import { MonitoringSensors } from '../components/monitoring/MonitoringSensors.jsx'
import './SystemMonitoringPage.css'

/** @import { ConnectionStatus } from '../types/seat.js' */
/** @import { SystemMonitoringData } from '../types/monitoring.js' */

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

/** @type {Record<ConnectionStatus, string>} */
const connectionLabels = { connected: '연결됨', connecting: '연결 중', disconnected: '연결 끊김' }

/** @param {{ monitoring: SystemMonitoringData | null }} props */
export function SystemMonitoringPage({ monitoring }) {
  const connection = monitoring?.seat.connectionStatus
  const connected = connection === 'connected'
  const updatedAt = monitoring?.controller.updatedAt

  return (
    <main className="monitor-page">
      <header className="monitor-nav">
        <Link to="/settings" aria-label="설정으로 돌아가기" className="monitor-back"><ThemedIcon src={back} /></Link>
        <p>시스템 모니터링</p>
        <span className="pill monitor-connection">
          {connected && <ThemedIcon src={connectionDot} />}{connection ? connectionLabels[connection] : '—'}
        </span>
      </header>
      <div className="monitor-heading">
        <h1>실시간 데이터</h1>
        <p>Arduino와 센서의 현재 상태를 확인합니다.</p>
        {monitoring?.isDemo && <span className="demo-badge">데모 데이터</span>}
      </div>
      {monitoring && (
        <>
          <div className="monitor-controller">
            <span className="monitor-controller-icon"><ThemedIcon src={controller} /></span>
            <div className="monitor-controller-copy">
              <p>{monitoring.controller.name}</p>
              <p className="monitor-received">
                {updatedAt ? <>마지막 수신 <time dateTime={updatedAt}>{timeFormat.format(new Date(updatedAt))}</time></> : '수신된 데이터 없음'}
              </p>
            </div>
            {connected && <ThemedIcon src={controllerDot} />}
          </div>
          {updatedAt && <MonitoringSensors data={monitoring} updatedAt={updatedAt} />}
          {updatedAt && <MonitoringDetails data={monitoring} />}
        </>
      )}
    </main>
  )
}
