import { Link } from 'react-router-dom'
import back from '../assets/monitoring/back.svg'
import controller from '../assets/monitoring/controller.svg'
import controllerDot from '../assets/monitoring/controller-dot.svg'
import connectionDot from '../assets/home/connection-dot.svg'
import { ThemedIcon } from '../components/common/ThemedIcon.jsx'
import { MonitoringDetails } from '../components/monitoring/MonitoringDetails.jsx'
import { MonitoringSensors } from '../components/monitoring/MonitoringSensors.jsx'
import { useSystemMonitoring } from '../hooks/useSystemMonitoring.js'
import './SystemMonitoringPage.css'

/** @import { ConnectionStatus, SeatStatus } from '../types/seat.js' */

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

/** @type {Record<ConnectionStatus, string>} */
const connectionLabels = { connected: '연결됨', connecting: '연결 중', disconnected: '연결 끊김' }

/** @import { SystemMonitoringData } from '../types/monitoring.js' */

/** @param {{ seat: SeatStatus, monitoring?: SystemMonitoringData | null }} props */
export function SystemMonitoringPage({ seat, monitoring = null }) {
  const data = useSystemMonitoring(seat, monitoring)
  const connection = data.seat.connectionStatus
  const connected = connection === 'connected'
  const updatedAt = data.controller.updatedAt
  const lastReceived = timeFormat.format(new Date(updatedAt))

  return (
    <main className="monitor-page">
      <header className="monitor-nav">
        <Link to="/settings" aria-label="설정으로 돌아가기" className="monitor-back"><ThemedIcon src={back} /></Link>
        <p>시스템 모니터링</p>
        <span className="pill monitor-connection">
          {connected && <ThemedIcon src={connectionDot} />}{connectionLabels[connection]}
        </span>
      </header>
      <div className="monitor-heading">
        <h1>실시간 데이터</h1>
        <p>Arduino와 센서의 현재 상태를 확인합니다.</p>
        {data.isDemo && <span className="demo-badge">데모 데이터</span>}
      </div>
      <div className="monitor-controller">
        <span className="monitor-controller-icon"><ThemedIcon src={controller} /></span>
        <div className="monitor-controller-copy">
          <p>{data.controller.name}</p>
          <p className="monitor-received">
            마지막 수신 <time dateTime={updatedAt} title={lastReceived}>{connected ? '방금 전' : lastReceived}</time>, {connected ? '정상 수신' : connectionLabels[connection]}
          </p>
        </div>
        {connected && <ThemedIcon src={controllerDot} />}
      </div>
      <MonitoringSensors data={data} />
      <MonitoringDetails data={data} />
    </main>
  )
}
