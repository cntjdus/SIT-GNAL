import chevron from '../../assets/home/chevron.svg'
import { hasPinkSignal, requestLabels } from '../../types/seat.js'
import { RequestPill } from '../common/RequestPill.jsx'
import { SeatStage } from '../common/SeatStage.jsx'
import { ThemedIcon } from '../common/ThemedIcon.jsx'
import { Destination } from '../layout/Destination.jsx'

/** @import { SeatStatus, OccupancyStatus } from '../../types/seat.js' */

/** @type {Record<OccupancyStatus, string>} */
const occupancyLabels = { available: '이용 가능', occupied: '착석', unknown: '—' }

/** @param {{ seat: SeatStatus }} props */
export function ConnectedSeatCard({ seat }) {
  const request = seat.priorityRequest === 'none' ? null : `${requestLabels[seat.priorityRequest]} 요청 중`

  return (
    <article className="connected-seat-card">
      <SeatStage compact showPinkSignal={hasPinkSignal(seat)}>
        <RequestPill request={seat.priorityRequest} />
      </SeatStage>
      <Destination className="connected-seat-link">
        <span className="connected-seat-copy">
          <span className="connected-seat-name">스마트 배려석 {seat.id}</span>
          <span className="connected-seat-status">{[occupancyLabels[seat.occupancy], request].filter(Boolean).join(', ')}</span>
        </span>
        <span className="menu-chevron"><ThemedIcon src={chevron} /></span>
      </Destination>
    </article>
  )
}
