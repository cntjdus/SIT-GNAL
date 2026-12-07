import seatIcon from '../../assets/home/menu-seat.svg'
import infoIcon from '../../assets/home/info.svg'
import chevron from '../../assets/home/chevron.svg'
import { ThemedIcon } from '../common/ThemedIcon.jsx'
import { Destination } from '../layout/Destination.jsx'

/** @param {{ seatsHref?: string, guideHref?: string }} props */
export function QuickMenu({ seatsHref, guideHref }) {
  const items = [
    { title: '좌석 상태 확인', description: '현재 이용 가능 여부 보기', icon: seatIcon, href: seatsHref },
    { title: '배려석 이용 방법', description: '요청 유형별 이용 안내', icon: infoIcon, href: guideHref },
  ]

  return (
    <section className="quick-menu" aria-labelledby="quick-menu-heading">
      <h2 id="quick-menu-heading">빠른 메뉴</h2>
      <ul>
        {items.map(({ title, description, icon, href }) => (
          <li key={title}>
            <Destination className="quick-menu-row" href={href}>
              <span className="menu-icon"><ThemedIcon src={icon} /></span>
              <span className="menu-copy">
                <span className="menu-title">{title}</span>
                <span className="menu-description">{description}</span>
              </span>
              <span className="menu-chevron"><ThemedIcon src={chevron} /></span>
            </Destination>
          </li>
        ))}
      </ul>
    </section>
  )
}
