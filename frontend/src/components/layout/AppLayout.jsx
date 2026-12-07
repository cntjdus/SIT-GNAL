import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNavigation } from './BottomNavigation.jsx'

export function AppLayout() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="app-shell">
      <Outlet />
      <BottomNavigation />
    </div>
  )
}
