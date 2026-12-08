import seatImage from '../../assets/home/seat.png'
import homeGlow from '../../assets/home/led-glow.svg'
import homeRing from '../../assets/home/led-ring.svg'
import homeLight from '../../assets/home/button-light.svg'
import compactGlow from '../../assets/seats/led-glow.svg'
import compactRing from '../../assets/seats/led-ring.svg'
import compactLight from '../../assets/seats/button-light.svg'

/** @import { ReactNode } from 'react' */

/** @import { SignalTone } from '../../types/seat.js' */

/** @param {{ tone: SignalTone | null, breathing?: boolean, compact?: boolean, children?: ReactNode }} props */
export function SeatStage({ tone, breathing = false, compact, children }) {
  return (
    <div className={compact ? 'seat-stage seat-stage--compact' : 'seat-stage'}>
      <div className="seat-visual" aria-hidden="true" data-tone={tone ?? undefined} data-breathing={breathing || undefined}>
        <img className="seat-image" src={seatImage} alt="" />
        {tone && (
          <>
            <img className="seat-glow" src={compact ? compactGlow : homeGlow} alt="" />
            <img className="seat-ring" src={compact ? compactRing : homeRing} alt="" />
            <img className="seat-light" src={compact ? compactLight : homeLight} alt="" />
          </>
        )}
      </div>
      {children}
    </div>
  )
}
