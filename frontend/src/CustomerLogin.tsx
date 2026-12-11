import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, Info, LockKeyhole, Mail, ShieldCheck, UserRound, Eye, EyeOff } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import { getApiErrorMessage } from './api/client'
import { loginUser } from './api/auth'
import { useAuth } from './auth/useAuth'
import { clearSessionExpiredNotice, hasSessionExpiredNotice } from './api/session'

type AccountRole = 'customer' | 'admin'
type FormErrors = { email?: string; password?: string }
type AlertState = { kind: 'info' | 'error'; message: string } | null

function CustomerLogin() {
  const location = useLocation()
  const navigationState = location.state as {
    from?: { pathname?: string }
    sessionExpired?: boolean
    message?: string
    email?: string
  } | null
  const [role, setRole] = useState<AccountRole>('customer')
  const [email, setEmail] = useState(navigationState?.email ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [alert, setAlert] = useState<AlertState>(() => {
    const expiredNotice = hasSessionExpiredNotice()
    if (navigationState?.sessionExpired || expiredNotice) {
      return { kind: 'error', message: 'Your session expired. Please sign in again.' }
    }
    return navigationState?.message ? { kind: 'info', message: navigationState.message } : null
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const isAdmin = role === 'admin'

  useEffect(() => {
    clearSessionExpiredNotice()
  }, [])

  function changeRole(nextRole: AccountRole) {
    setRole(nextRole)
    setErrors({})
    setAlert(null)
  }

  function showInfoMessage(message: string) {
    setAlert({ kind: 'info', message })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAlert(null)

    const nextErrors: FormErrors = {}
    const normalizedEmail = email.trim().toLowerCase()

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Enter your password.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const result = await loginUser(normalizedEmail, password)
      const requestedRole = isAdmin ? 'ADMIN' : 'CUSTOMER'
      if (result.role !== requestedRole) {
        setAlert({
          kind: 'error',
          message: `This account has ${result.role} access. Select the matching account type to continue.`,
        })
        return
      }

      signIn({ accessToken: result.access_token, role: result.role })
      const requestedPath = navigationState?.from?.pathname
      const destination = result.role === 'ADMIN'
        ? requestedPath?.startsWith('/admin') ? requestedPath : '/admin'
        : requestedPath && !requestedPath.startsWith('/admin') ? requestedPath : '/'
      navigate(destination, { replace: true })
    } catch (error) {
      setAlert({ kind: 'error', message: getApiErrorMessage(error, 'Sign in failed. Please try again.') })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      image="/assets/images/hero_aerial_city.jpg"
      imageAlt="Aerial night view of illuminated city avenues"
      panelLabel="51.5072° N, 0.1276° W"
      eyebrow="MEMBER ACCESS"
      heading={<>Return to your <em>somewhere.</em></>}
      description="Sign in to manage your upcoming tickets, saved coordinates, and cultural bookings across the city."
      headerAction={
        !isAdmin && (
          <Link className="auth-header-action" to="/register">
            Create Account <span aria-hidden="true">→</span>
          </Link>
        )
      }
    >
      <div className="auth-form-stack">
        <div className="auth-role-tabs" role="tablist" aria-label="Account role">
          <button
            className="auth-role-tab"
            type="button"
            role="tab"
            aria-selected={!isAdmin}
            onClick={() => changeRole('customer')}
          >
            <UserRound size={15} aria-hidden="true" />
            Customer
          </button>
          <button
            className="auth-role-tab"
            type="button"
            role="tab"
            aria-selected={isAdmin}
            onClick={() => changeRole('admin')}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            Administrator
          </button>
        </div>

        <div className="auth-heading-block">
          <span className="auth-mono auth-eyebrow">{isAdmin ? 'CITY PULSE STUDIO' : 'EVENTRA ACCESS'}</span>
          <h1>{isAdmin ? 'City Pulse Sign In' : 'Welcome back'}</h1>
          <p>
            {isAdmin
              ? 'Sign in with your provisioned administrator account to manage the Eventra catalogue.'
              : 'Sign in with your Eventra customer account to manage bookings and explore upcoming events.'}
          </p>
        </div>

        {alert && (
          <div className={`auth-alert${alert.kind === 'error' ? ' auth-alert-error' : ''}`} role="alert">
            {alert.kind === 'error' ? <AlertCircle size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
            <span>{alert.message}</span>
          </div>
        )}

        <form className="auth-form-stack" noValidate onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="auth-field-label">Email Address</span>
            <span className="auth-input-wrap">
              <Mail className="auth-input-icon" size={18} aria-hidden="true" />
              <input
                className="auth-input auth-input-with-icon"
                type="email"
                autoComplete="email"
                placeholder={isAdmin ? 'administrator@eventra.example' : 'name@example.com'}
                value={email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setErrors((previous) => ({ ...previous, email: undefined }))
                }}
              />
            </span>
            {errors.email && <span className="auth-field-error" id="login-email-error">{errors.email}</span>}
          </label>

          <div className="auth-field">
            <div className="auth-label-row">
              <label htmlFor="login-password">Password</label>
              <button
                className="auth-inline-link"
                type="button"
                onClick={() => showInfoMessage(
                  isAdmin
                    ? 'Administrator password resets are managed by the system operator.'
                    : 'Password reset is not available yet. Contact the system operator for assistance.',
                )}
              >
                Forgot password?
              </button>
            </div>
            <span className="auth-input-wrap">
              <LockKeyhole className="auth-input-icon" size={18} aria-hidden="true" />
              <input
                className="auth-input auth-input-with-icon auth-input-with-toggle"
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setErrors((previous) => ({ ...previous, password: undefined }))
                }}
              />
              <button
                className="auth-password-toggle"
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </span>
            {errors.password && <span className="auth-field-error" id="login-password-error">{errors.password}</span>}
          </div>

          <button className="auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : isAdmin ? 'Sign In to City Pulse' : 'Sign In to Eventra'}
          </button>
        </form>

        {isAdmin ? (
          <div className="auth-form-footer">
            <span>Administrator accounts are provisioned internally.</span>
            <Link to="/sign-in" onClick={() => changeRole('customer')}>Customer Sign In</Link>
          </div>
        ) : (
          <div className="auth-form-footer">
            <span>New to Eventra?</span>
            <Link to="/register">Register Customer Account</Link>
          </div>
        )}
      </div>
    </AuthLayout>
  )
}

export default CustomerLogin
