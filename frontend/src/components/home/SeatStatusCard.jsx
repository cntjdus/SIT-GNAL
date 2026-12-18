import { ledModeLabels, requestLabels, signalTone, toneLabels } from '../../types/seat.js'
import { RequestPill } from '../common/RequestPill.jsx'
import pregnantDot from '../../assets/home/pregnant-dot.svg'
import { Destination } from '../layout/Destination.jsx'

/** @import { SeatStatus } from '../../types/seat.js' */

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

/**
 * @param {{ seat: SeatStatus, detailsHref?: string }} props
 */
export function SeatStatusCard({ seat, detailsHref }) {
  const hasRequest = seat.priorityRequest !== 'none'
  const tone = signalTone(seat)
  const title = hasRequest ? <>좌석에 요청 신호가<br />도착했어요.</> :
    seat.occupancy === 'occupied' ? '좌석을 이용 중이에요.' :
    seat.occupancy === 'available' ? '좌석이 비어 있어요.' : '좌석 상태를 확인하고 있어요.'
  const description = seat.connectionStatus !== 'connected' ? '좌석과 연결되지 않아 실시간 상태를 확인할 수 없어요.' :
    tone && seat.occupancy === 'occupied' ? `착석자가 감지되어 ${toneLabels[tone]} LED${seat.vibrationActive ? '와 진동' : ''}로 알리고 있어요.` :
    tone ? `좌석이 비어 있어 ${toneLabels[tone]} LED를 켜 두었어요.` :
    seat.occupancy === 'occupied' ? '착석자가 감지되었어요.' :
    seat.occupancy === 'available' ? '요청이 들어오면 좌석의 LED로 알려 드려요.' : null

  return (
    <section className="seat-sheet" aria-labelledby="seat-heading">
      <div className="seat-heading-row">
        <p className="seat-name">스마트 배려석 {seat.id}</p>
        <RequestPill request={seat.priorityRequest} />
      </div>
      <h1 id="seat-heading">{title}</h1>
      {description && <p className="seat-description">{description}</p>}
      <dl className="seat-summary">
        <div>
          <dt>요청</dt>
          <dd>{seat.priorityRequest === 'pregnant' && <img src={pregnantDot} alt="" />}{seat.priorityRequest === 'elderly' && <span className="request-dot--yellow" aria-hidden="true" />}{requestLabels[seat.priorityRequest]}</dd>
        </div>
        <div><dt>LED</dt><dd>{seat.ledMode ? ledModeLabels[seat.ledMode] : '—'}</dd></div>
        <div><dt>진동</dt><dd>{seat.vibrationActive ? '켜짐' : '—'}</dd></div>
      </dl>
      <Destination className="seat-details" href={detailsHref}>상세 보기</Destination>
      {(hasRequest && seat.requestedAt || seat.updatedAt || seat.isDemo) && (
        <div className="seat-meta">
          <p>
            {hasRequest && seat.requestedAt && (
              <><time dateTime={seat.requestedAt}>{timeFormat.format(new Date(seat.requestedAt))}</time> 요청</>
            )}
            {seat.updatedAt && (
              <>{hasRequest && seat.requestedAt && ', '}<time dateTime={seat.updatedAt}>{timeFormat.format(new Date(seat.updatedAt))}</time> 업데이트</>
            )}
          </p>
          {seat.isDemo && <span className="demo-badge">데모 데이터</span>}
        </div>
      )}
    </section>
  )
}
