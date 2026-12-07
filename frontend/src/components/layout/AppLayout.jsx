import { useEffect } from 'react'
import { Outlet, useLocation, useMatch } from 'react-router-dom'
import { BottomNavigation } from './BottomNavigation.jsx'

export function AppLayout() {
  const { pathname } = useLocation()
  const isMonitoring = useMatch('/settings/monitoring')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={isMonitoring ? 'app-shell' : 'app-shell app-shell--with-nav'}>
      <Outlet />
      {!isMonitoring && <BottomNavigation />}
    </div>
  )
}
