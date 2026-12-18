import connectionDot from '../assets/home/connection-dot.svg'
import { ThemedIcon } from '../components/common/ThemedIcon.jsx'
import { ConnectedSeatCard } from '../components/seats/ConnectedSeatCard.jsx'
import { SeatLegend } from '../components/seats/SeatLegend.jsx'
import './SeatStatusPage.css'

/** @import { SeatStatus } from '../types/seat.js' */

/** @param {{ seats: SeatStatus[], detailsHref?: string }} props */
export function SeatStatusPage({ seats, detailsHref }) {
  const connectedSeats = seats.filter(seat => seat.connectionStatus === 'connected')
  const counts = [
    { label: '연결됨', count: connectedSeats.length, unit: '대' },
    { label: '이용 가능', count: connectedSeats.filter(seat => seat.occupancy === 'available').length, unit: '석' },
    { label: '착석 중', count: connectedSeats.filter(seat => seat.occupancy === 'occupied').length, unit: '석' },
  ]

  return (
    <main className="seat-status-page">
      <header className="seat-page-heading">
        <h1>좌석 현황</h1>
        <p>현재 배려석의 이용 가능 여부를 확인해 보세요.</p>
      </header>
      <dl className="seat-counts" aria-label="좌석 현황 요약">
        {counts.map(({ label, count, unit }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}<span>{unit}</span></dd>
          </div>
        ))}
      </dl>
      <section className="connected-seats" aria-labelledby="connected-seats-title">
        <div className="connected-seats-heading">
          <h2 id="connected-seats-title">연결된 좌석</h2>
          {connectedSeats.length > 0 && (
            <span className="pill live-connection">
              <ThemedIcon src={connectionDot} />실시간 연결
              {connectedSeats.every(seat => seat.isDemo) && <span className="visually-hidden"> (데모 데이터)</span>}
            </span>
          )}
        </div>
        {connectedSeats.length === 0 && <p className="backend-notice">연결된 좌석이 없어요.</p>}
        {connectedSeats.map(seat => <ConnectedSeatCard key={seat.id} seat={seat} detailsHref={detailsHref} />)}
      </section>
      <SeatLegend />
    </main>
  )
}
