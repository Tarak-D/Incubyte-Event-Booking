import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import type { AccountRole } from '../api/session'

export default function ProtectedRoute({ role }: { role?: AccountRole }) {
  const { session } = useAuth()
  const location = useLocation()

  if (!session) {
    return <Navigate to="/sign-in" replace state={{ from: location }} />
  }

  if (role && session.role !== role) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
