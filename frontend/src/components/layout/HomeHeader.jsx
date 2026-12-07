import wordmarkColon from '../../assets/home/wordmark-colon.svg'
import connectionDot from '../../assets/home/connection-dot.svg'
import bell from '../../assets/home/header-bell.svg'
import { ThemedIcon } from '../common/ThemedIcon.jsx'
import { Destination } from './Destination.jsx'

/** @import { ConnectionStatus } from '../../types/seat.js' */

/**
 * @param {{ connection: ConnectionStatus, notificationsHref?: string }} props
 */
export function HomeHeader({ connection, notificationsHref }) {
  const connected = connection === 'connected'
  const connectionLabel = connection === 'connecting' ? '연결 중' : '연결 끊김'

  return (
    <header className="home-header">
      <div className="wordmark" role="img" aria-label="SIT:GNAL">
        <span>SIT</span>
        <img src={wordmarkColon} alt="" />
        <span>GNAL</span>
      </div>
      <div className="header-actions">
        <span className="pill connection-pill" role="status">
          {connected ? <><ThemedIcon src={connectionDot} />연결됨</> : <><span className="visually-hidden">{connectionLabel}</span><span aria-hidden="true">—</span></>}
        </span>
        <Destination className="header-bell" href={notificationsHref} label="알림">
          <ThemedIcon src={bell} />
        </Destination>
      </div>
    </header>
  )
}
