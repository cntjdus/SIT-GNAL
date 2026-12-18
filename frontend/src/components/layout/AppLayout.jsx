import { useLayoutEffect } from 'react'
import { Outlet, useLocation, useMatch } from 'react-router-dom'
import { BottomNavigation } from './BottomNavigation.jsx'

/** @param {{ notice?: string | null }} props */
export function AppLayout({ notice }) {
  const { pathname } = useLocation()
  const isMonitoring = useMatch('/settings/monitoring')

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={isMonitoring ? 'app-shell' : 'app-shell app-shell--with-nav'}>
      {notice && <p className="backend-notice" role="status">{notice}</p>}
      <Outlet />
      {!isMonitoring && <BottomNavigation />}
    </div>
  )
}
