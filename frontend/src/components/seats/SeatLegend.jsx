import available from '../../assets/seats/legend-available.svg'
import occupied from '../../assets/seats/legend-occupied.svg'
import elderly from '../../assets/seats/legend-elderly.svg'
import pregnant from '../../assets/seats/legend-pregnant.svg'

const items = [
  { label: '이용 가능', icon: available },
  { label: '착석 중', icon: occupied },
  { label: '노약자 요청', icon: elderly },
  { label: '임산부 요청', icon: pregnant },
]

export function SeatLegend() {
  return (
    <section className="seat-legend" aria-labelledby="seat-legend-title">
      <h2 id="seat-legend-title">상태 범례</h2>
      <ul>
        {items.map(({ label, icon }) => <li key={label}><img src={icon} alt="" />{label}</li>)}
      </ul>
      <p>노랑과 핑크는 좌석의 실제 LED 색과 같아요. 빈자리와 착석은 색 없이 표시해요.</p>
    </section>
  )
}
