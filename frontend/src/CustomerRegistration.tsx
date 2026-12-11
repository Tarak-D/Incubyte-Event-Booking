import { useState, type FormEvent } from 'react'
import { AlertCircle, Info, LockKeyhole, Mail, UserRound, Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import { registerCustomer } from './api/auth'
import { getApiErrorMessage } from './api/client'

type RegistrationErrors = { name?: string; email?: string; password?: string }

function CustomerRegistration() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<RegistrationErrors>({})
  const [alert, setAlert] = useState<{ kind: 'info' | 'error'; message: string } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAlert(null)

    const nextErrors: RegistrationErrors = {}
    const trimmedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()

    if (trimmedName.length < 2) {
      nextErrors.name = 'Enter your full name.'
    }

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    } else if (
      normalizedEmail.startsWith('admin@') ||
      normalizedEmail.startsWith('ops@')
    ) {
      nextErrors.email = 'Administrator accounts cannot be created via public registration.'
    }

    if (password.length < 12 || password.length > 128) {
      nextErrors.password = 'Password must be between 12 and 128 characters.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const registered = await registerCustomer({
        name: trimmedName,
        email: normalizedEmail,
        password,
      })
      navigate('/sign-in', {
        replace: true,
        state: {
          message: 'Your customer account was created. Sign in to continue.',
          email: registered.email,
        },
      })
    } catch (error) {
      setAlert({ kind: 'error', message: getApiErrorMessage(error, 'Registration failed. Please try again.') })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      image="/assets/images/event_art_pavilion.jpg"
      imageAlt="Contemporary light art installation inside a dark gallery space"
      panelLabel="Customer Membership"
      eyebrow="JOIN THE ATLAS"
      heading={<>Discover what moves <em>your city.</em></>}
      description="Customer membership is designed for concerts, exhibitions, and cultural gatherings with instant digital passes."
      headerAction={
        <Link className="auth-header-action" to="/sign-in">
          Sign In <span aria-hidden="true">→</span>
        </Link>
      }
    >
      <div className="auth-form-stack">
        <div className="auth-heading-block">
          <span className="auth-mono auth-eyebrow">CUSTOMER REGISTRATION</span>
          <h1>Create your account</h1>
          <p>Public registration is intended for a standard Customer account for event discovery and ticket booking.</p>
        </div>

        {alert && (
          <div className={`auth-alert${alert.kind === 'error' ? ' auth-alert-error' : ''}`} role={alert.kind === 'error' ? 'alert' : 'status'}>
            {alert.kind === 'error' ? <AlertCircle size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
            <span>{alert.message}</span>
          </div>
        )}

        <form className="auth-form-stack" noValidate onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="auth-field-label">Full Name</span>
            <span className="auth-input-wrap">
              <UserRound className="auth-input-icon" size={18} aria-hidden="true" />
              <input
                className="auth-input auth-input-with-icon"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                value={name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'registration-name-error' : undefined}
                onChange={(event) => {
                  setName(event.target.value)
                  setErrors((previous) => ({ ...previous, name: undefined }))
                }}
              />
            </span>
            {errors.name && <span className="auth-field-error" id="registration-name-error">{errors.name}</span>}
          </label>

          <label className="auth-field">
            <span className="auth-field-label">Email Address</span>
            <span className="auth-input-wrap">
              <Mail className="auth-input-icon" size={18} aria-hidden="true" />
              <input
                className="auth-input auth-input-with-icon"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'registration-email-error' : undefined}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setErrors((previous) => ({ ...previous, email: undefined }))
                }}
              />
            </span>
            {errors.email && <span className="auth-field-error" id="registration-email-error">{errors.email}</span>}
          </label>

          <div className="auth-field">
            <label className="auth-field-label" htmlFor="registration-password">Password</label>
            <span className="auth-input-wrap">
              <LockKeyhole className="auth-input-icon" size={18} aria-hidden="true" />
              <input
                className="auth-input auth-input-with-icon auth-input-with-toggle"
                id="registration-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="12–128 characters"
                value={password}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'registration-password-error' : 'registration-password-help'}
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
            <span className="auth-field-help" id="registration-password-help">Use 12–128 characters.</span>
            {errors.password && <span className="auth-field-error" id="registration-password-error">{errors.password}</span>}
          </div>

          <button className="auth-submit" type="submit" disabled={isSubmitting}>
            <span>{isSubmitting ? 'Creating account…' : 'Create Customer Account'}</span>
          </button>
        </form>

        <div className="auth-form-footer">
          <span>Already have an account?</span>
          <Link to="/sign-in">Sign In</Link>
        </div>
      </div>
    </AuthLayout>
  )
}

export default CustomerRegistration
