import chevron from '../../assets/home/chevron.svg'
import { requestLabels, signalTone } from '../../types/seat.js'
import { RequestPill } from '../common/RequestPill.jsx'
import { SeatStage } from '../common/SeatStage.jsx'
import { ThemedIcon } from '../common/ThemedIcon.jsx'
import { Destination } from '../layout/Destination.jsx'

/** @import { SeatStatus, OccupancyStatus } from '../../types/seat.js' */

/** @type {Record<OccupancyStatus, string>} */
const occupancyLabels = { available: '이용 가능', occupied: '착석', unknown: '—' }

/** @param {{ seat: SeatStatus, detailsHref?: string }} props */
export function ConnectedSeatCard({ seat, detailsHref }) {
  const request = seat.priorityRequest === 'none' ? null : `${requestLabels[seat.priorityRequest]} 요청 중`

  return (
    <article className="connected-seat-card">
      <SeatStage compact tone={signalTone(seat)} breathing={seat.ledMode === 'breathing'}>
        <RequestPill request={seat.priorityRequest} />
      </SeatStage>
      <Destination className="connected-seat-link" href={detailsHref}>
        <span className="connected-seat-copy">
          <span className="connected-seat-name">스마트 배려석 {seat.id}</span>
          <span className="connected-seat-status">{[occupancyLabels[seat.occupancy], request].filter(Boolean).join(', ')}</span>
        </span>
        <span className="menu-chevron"><ThemedIcon src={chevron} /></span>
      </Destination>
    </article>
  )
}
