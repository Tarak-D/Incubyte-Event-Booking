import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { clearSession, getSession, markSessionExpired, saveSession, sessionExpiredEvent, type AuthSession } from '../api/session'
import { AuthContext, type AuthContextValue } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => getSession())
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    function handleExpiredSession() {
      clearSession()
      setSession(null)
      markSessionExpired()
      if (location.pathname !== '/sign-in') {
        navigate('/sign-in', {
          replace: true,
          state: { from: location },
        })
      }
    }

    window.addEventListener(sessionExpiredEvent, handleExpiredSession)
    return () => window.removeEventListener(sessionExpiredEvent, handleExpiredSession)
  }, [location, navigate])

  const value = useMemo<AuthContextValue>(() => ({
    session,
    signIn(nextSession) {
      saveSession(nextSession)
      setSession(nextSession)
    },
    signOut() {
      clearSession()
      setSession(null)
    },
  }), [session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
