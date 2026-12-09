import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/store'
import type { ProtectedRouteProps } from '@/types'

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoutes = ['/', '/success'] }) => {
  const location = useLocation()
  const selectedLocation = useAppSelector((state) => state.booking.selectedLocation)

  // Kiểm tra xem route hiện tại có trong danh sách cho phép không
  const isAllowedRoute = allowedRoutes.some((route) => {
    if (route.includes(':')) {
      // Xử lý dynamic route như /location/:location
      const routePattern = route.replace(/:[^/]+/g, '[^/]+')
      const regex = new RegExp(`^${routePattern}$`)
      return regex.test(location.pathname)
    }
    return location.pathname === route
  })

  // Nếu là route được phép hoặc có selectedServices thì cho phép truy cập
  if (isAllowedRoute || selectedLocation) {
    return <>{children}</>
  }

  // Nếu không có selectedServices và không phải route được phép thì redirect về home
  return <Navigate to='/' replace />
}

export default ProtectedRoute
