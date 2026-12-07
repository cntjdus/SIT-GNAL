import { NavLink } from 'react-router-dom'
import homeActive from '../../assets/home/tab-home.svg'
import seatsInactive from '../../assets/home/tab-seat.svg'
import bellIcon from '../../assets/home/tab-bell.svg'
import settingsIcon from '../../assets/home/tab-settings.svg'
import homeInactive from '../../assets/seats/tab-home-inactive.svg'
import seatsActive from '../../assets/seats/tab-seat-active.svg'
import bellActive from '../../assets/notifications/tab-bell-active.svg'
import settingsActive from '../../assets/settings/tab-settings-active.svg'
import { ThemedIcon } from '../common/ThemedIcon.jsx'

const linkedTabs = [
  { id: 'home', label: '홈', to: '/', activeIcon: homeActive, inactiveIcon: homeInactive },
  { id: 'seats', label: '좌석', to: '/seats', activeIcon: seatsActive, inactiveIcon: seatsInactive },
  { id: 'notifications', label: '알림', to: '/notifications', activeIcon: bellActive, inactiveIcon: bellIcon },
  { id: 'settings', label: '설정', to: '/settings', activeIcon: settingsActive, inactiveIcon: settingsIcon },
]

export function BottomNavigation() {
  return (
    <nav className="bottom-navigation" aria-label="하단 내비게이션">
      {linkedTabs.map(({ id, label, to, activeIcon, inactiveIcon }) => (
        <NavLink key={id} className="bottom-tab" to={to} end>
          {({ isActive }) => (
            <>
              <span className={`tab-icon tab-icon--${id}`}>
                <ThemedIcon src={isActive ? activeIcon : inactiveIcon} />
              </span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
