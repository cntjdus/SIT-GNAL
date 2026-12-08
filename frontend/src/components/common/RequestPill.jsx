import requestDot from '../../assets/home/request-dot.svg'

/** @import { PriorityRequestType } from '../../types/seat.js' */

/** @param {{ request: PriorityRequestType }} props */
export function RequestPill({ request }) {
  if (request === 'none') return null

  const pregnant = request === 'pregnant'
  return (
    <span className={pregnant ? 'pill request-pill request-pill--pink' : 'pill request-pill request-pill--yellow'}>
      {pregnant ? <img src={requestDot} alt="" /> : <span className="request-dot--yellow" aria-hidden="true" />}
      요청 중
    </span>
  )
}
