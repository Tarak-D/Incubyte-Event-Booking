import { useState, type FormEvent } from 'react'
import { AlertCircle, Info, LockKeyhole, Mail, ShieldCheck, UserRound, Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout'

type AccountRole = 'customer' | 'admin'
type FormErrors = { email?: string; password?: string }
type AlertState = { kind: 'info' | 'error'; message: string } | null

function CustomerLogin() {
  const [role, setRole] = useState<AccountRole>('customer')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [alert, setAlert] = useState<AlertState>(null)

  const isAdmin = role === 'admin'

  function changeRole(nextRole: AccountRole) {
    setRole(nextRole)
    setErrors({})
    setAlert(null)
  }

  function showPrototypeMessage(message: string) {
    setAlert({ kind: 'info', message })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAlert(null)

    const nextErrors: FormErrors = {}
    const normalizedEmail = email.trim().toLowerCase()

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    showPrototypeMessage(
      isAdmin
        ? 'Administrator sign-in is a prototype preview only. No credentials were sent, no role was granted, and no session was created.'
        : 'Customer sign-in is a prototype preview only. No credentials were sent, no account was accessed, and no session was created.',
    )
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
              ? 'Administrator access is not available in this frontend preview.'
              : 'Sign in with your Eventra customer account to manage bookings and explore the Discovery Atlas.'}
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
                onClick={() => showPrototypeMessage(
                  isAdmin
                    ? 'Administrator password resets are managed internally and are unavailable in this preview.'
                    : 'Password reset is unavailable in this prototype. No reset email has been sent.',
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

          <button className="auth-submit" type="submit">
            {isAdmin ? 'Sign In to City Pulse' : 'Sign In to Eventra'}
          </button>
        </form>

        <div className="auth-demo-panel">
          <div className="auth-demo-heading">
            <strong>{isAdmin ? 'Administrator Preview · Prototype Only' : 'Customer Demo · Prototype Only'}</strong>
            <button
              className="auth-demo-button"
              type="button"
              onClick={() => showPrototypeMessage(
                isAdmin
                  ? 'Administrator demo preview only. No credentials are provided and no admin access is granted.'
                  : 'Customer demo preview only. No credentials are provided and no account or session is accessed.',
              )}
            >
              Preview Demo
            </button>
          </div>
          <p>
            {isAdmin
              ? 'Administrator access is not connected. Selecting this role does not grant permissions or open an admin dashboard.'
              : 'Authentication is not connected. This preview does not display demo credentials or create a signed-in session.'}
          </p>
        </div>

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
