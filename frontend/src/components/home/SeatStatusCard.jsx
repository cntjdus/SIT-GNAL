import { requestLabels } from '../../types/seat.js'
import { RequestPill } from '../common/RequestPill.jsx'
import pregnantDot from '../../assets/home/pregnant-dot.svg'
import { Destination } from '../layout/Destination.jsx'

/** @import { SeatStatus } from '../../types/seat.js' */

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

/**
 * @param {{ seat: SeatStatus, showPinkSignal: boolean, detailsHref?: string }} props
 */
export function SeatStatusCard({ seat, showPinkSignal, detailsHref }) {
  const hasRequest = seat.priorityRequest !== 'none'
  const title = hasRequest ? <>좌석에 요청 신호가<br />도착했어요.</> : '좌석 상태 확인'

  return (
    <section className="seat-sheet" aria-labelledby="seat-heading">
      <div className="seat-heading-row">
        <p className="seat-name">스마트 배려석 {seat.id}</p>
        <RequestPill request={seat.priorityRequest} />
      </div>
      <h1 id="seat-heading">{title}</h1>
      {showPinkSignal && seat.occupancy === 'occupied' && seat.vibrationActive && (
        <p className="seat-description">착석자가 감지되어 핑크색 LED와 진동으로 알리고 있어요.</p>
      )}
      {seat.occupancy === 'available' && (
        <p className="seat-description">이용 가능</p>
      )}
      {seat.occupancy === 'occupied' && !(showPinkSignal && seat.vibrationActive) && (
        <p className="seat-description">착석자가 감지되었어요.</p>
      )}
      <dl className="seat-summary">
        <div>
          <dt>요청</dt>
          <dd>{seat.priorityRequest === 'pregnant' && <img src={pregnantDot} alt="" />}{requestLabels[seat.priorityRequest]}</dd>
        </div>
        <div><dt>LED</dt><dd>{seat.ledMode === 'breathing' ? '호흡형 점멸' : '—'}</dd></div>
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
              <>{hasRequest && seat.requestedAt && ', '}<time dateTime={seat.updatedAt}>{seat.isDemo ? '방금 전' : timeFormat.format(new Date(seat.updatedAt))}</time> 업데이트</>
            )}
          </p>
          {seat.isDemo && <span className="demo-badge">데모 데이터</span>}
        </div>
      )}
    </section>
  )
}
