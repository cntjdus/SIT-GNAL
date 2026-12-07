import { SeatStage } from '../components/common/SeatStage.jsx'
import { QuickMenu } from '../components/home/QuickMenu.jsx'
import { SeatStatusCard } from '../components/home/SeatStatusCard.jsx'
import { HomeHeader } from '../components/layout/HomeHeader.jsx'
import { hasPinkSignal } from '../types/seat.js'

/** @import { SeatStatus } from '../types/seat.js' */

/** @param {{ seat: SeatStatus, routes?: Partial<Record<'seats' | 'notifications' | 'details' | 'guide', string>> }} props */
export function HomePage({ seat, routes = {} }) {
  const showPinkSignal = hasPinkSignal(seat)

  return (
    <div className="home-hero">
      <HomeHeader connection={seat.connectionStatus} notificationsHref={routes.notifications} />
      <main>
        <SeatStage showPinkSignal={showPinkSignal} />
        <SeatStatusCard seat={seat} showPinkSignal={showPinkSignal} detailsHref={routes.details} />
        <QuickMenu seatsHref={routes.seats} guideHref={routes.guide} />
      </main>
    </div>
  )
}
