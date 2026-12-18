import colon from '../assets/home/wordmark-colon.svg'
import connectionDot from '../assets/home/connection-dot.svg'
import { ThemedIcon } from '../components/common/ThemedIcon.jsx'
import { ToggleSwitch } from '../components/common/ToggleSwitch.jsx'
import { SettingsItem } from '../components/settings/SettingsItem.jsx'
import { useTheme } from '../contexts/theme.js'
import './SettingsPage.css'

/** @import { ServicePreferences } from '../hooks/useServicePreferences.js' */
/** @import { ConnectionStatus, SeatStatus } from '../types/seat.js' */

const serviceSwitches = /** @type {const} */ ([
  { key: 'seatAlerts', label: '좌석 상태 변경 알림' },
  { key: 'requestAlerts', label: '요청 상태 알림' },
  { key: 'animations', label: '화면 애니메이션' },
  { key: 'reduceMotion', label: '움직임 줄이기' },
])

/** @type {Record<ConnectionStatus, string>} */
const connectionLabels = { connected: '연결됨', connecting: '연결 중', disconnected: '연결 끊김' }

/** @param {{ seat: SeatStatus | null, preferences: ServicePreferences, onPreferenceChange: (key: keyof ServicePreferences) => void }} props */
export function SettingsPage({ seat, preferences, onPreferenceChange }) {
  const { isDarkMode, toggleTheme } = useTheme()
  const connection = seat?.connectionStatus
  const connected = connection === 'connected'

  return (
    <main className="settings-page">
      <h1>설정</h1>
      <section className="settings-section" aria-labelledby="settings-service">
        <h2 id="settings-service">서비스 설정</h2>
        <ul>
          {serviceSwitches.map(({ key, label }) => (
            <li key={key}>
              <ToggleSwitch label={label} checked={preferences[key]} onChange={() => onPreferenceChange(key)} />
            </li>
          ))}
          <li><ToggleSwitch label="다크 모드" checked={isDarkMode} onChange={toggleTheme} /></li>
        </ul>
      </section>
      <section className="settings-section" aria-labelledby="settings-device">
        <h2 id="settings-device">디바이스 설정</h2>
        <ul>
          <li><SettingsItem label="연결된 스마트 배려석" description={connected && seat ? `스마트 배려석 ${seat.id}` : '—'} href="/seats" /></li>
          <li>
            <SettingsItem label="연결 상태" trailing={
              <span className="pill settings-connection" role="status">
                {connected && <ThemedIcon src={connectionDot} />}
                {connection ? connectionLabels[connection] : '—'}
              </span>
            } />
          </li>
          <li><SettingsItem label="연결 서버 설정" /></li>
        </ul>
      </section>
      <section className="settings-section" aria-labelledby="settings-system">
        <h2 id="settings-system">시스템</h2>
        <ul>
          <li><SettingsItem label="실시간 시스템 모니터링" href="/settings/monitoring" /></li>
          <li><SettingsItem label="AI 및 센서 분석" /></li>
          <li><SettingsItem label="실험 데이터 수집" /></li>
        </ul>
      </section>
      <section className="settings-section" aria-labelledby="settings-guide">
        <h2 id="settings-guide">이용 안내</h2>
        <ul>
          <li><SettingsItem label="배려석 이용 방법" /></li>
          <li><SettingsItem label="서비스 이용 안내" /></li>
          <li><SettingsItem label="개인정보 관련 안내" /></li>
        </ul>
      </section>
      <footer className="settings-footer">
        <div className="wordmark" role="img" aria-label="SIT:GNAL"><span>SIT</span><img src={colon} alt="" /><span>GNAL</span></div>
        <p>말하지 않아도, 전해질 수 있도록.</p>
        <p className="settings-version">Version 1.0 Demo</p>
      </footer>
    </main>
  )
}
