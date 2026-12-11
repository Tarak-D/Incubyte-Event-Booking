import { useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, Info, LockKeyhole, MapPin, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerAreaLayout from './CustomerAreaLayout'

type ProfileErrors = { name?: string; email?: string }
type PasswordErrors = { current?: string; next?: string; confirm?: string }

function CustomerProfile() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [profilePreview, setProfilePreview] = useState<{ name: string; email: string } | null>(null)
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({})
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [preferences, setPreferences] = useState({ bookingAlerts: false, atlasDispatch: false })
  const [preferenceMessage, setPreferenceMessage] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({})
  const [passwordMessage, setPasswordMessage] = useState<{ kind: 'info' | 'error'; text: string } | null>(null)

  function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileMessage(null)

    const nextErrors: ProfileErrors = {}
    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName) {
      nextErrors.name = 'Name is required.'
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      nextErrors.email = 'Enter a valid email address.'
    }

    setProfileErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setProfilePreview({ name: trimmedName, email: trimmedEmail })
    setProfileMessage('Local preview updated. Changes were not saved or sent to a service.')
  }

  function handlePreferenceChange(key: 'bookingAlerts' | 'atlasDispatch', checked: boolean) {
    setPreferences((current) => ({ ...current, [key]: checked }))
    setPreferenceMessage('Preference changes are a local preview only and are not saved.')
  }

  function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordMessage(null)

    const nextErrors: PasswordErrors = {}
    if (!currentPassword) {
      nextErrors.current = 'Enter your current password.'
    }
    if (!newPassword || newPassword.length < 8) {
      nextErrors.next = 'New password must be at least 8 characters.'
    }
    if (newPassword !== confirmPassword) {
      nextErrors.confirm = 'New passwords do not match.'
    }

    setPasswordErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setPasswordMessage({ kind: 'error', text: 'Check the password fields; no password was changed.' })
      return
    }

    setPasswordMessage({ kind: 'info', text: 'Password change preview only. No password was changed or sent.' })
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
  }

  const displayName = profilePreview?.name ?? 'No customer profile available'
  const displayEmail = profilePreview?.email ?? 'Account details are not loaded'

  return (
    <CustomerAreaLayout activePage="profile">
      <section className="customer-page-heading" aria-labelledby="profile-heading">
        <div className="customer-heading-copy">
          <span className="customer-eyebrow">ACCOUNT PROFILE · PREVIEW</span>
          <h1 id="profile-heading">Customer <em>Profile</em></h1>
          <p>Profile data is not connected. Form changes and account preferences stay in this preview only.</p>
        </div>
        <Link className="customer-secondary-link" to="/sign-in">
          <ShieldCheck size={16} aria-hidden="true" />
          Sign In
        </Link>
      </section>

      <div className="profile-layout">
        <aside className="profile-sidebar" aria-label="Profile summary">
          <section className="profile-card">
            <div className="profile-summary">
              <div className="profile-avatar" aria-hidden="true"><UserRound size={23} /></div>
              <div className="profile-summary-copy">
                <h2>{displayName}</h2>
                <p>{displayEmail}</p>
              </div>
            </div>
            {profilePreview && <span className="profile-preview-badge">LOCAL PREVIEW · NOT SAVED</span>}
            <div className="profile-detail-list">
              <div className="profile-detail-row">
                <span>Account Role</span>
                <span className="profile-role">NOT CONNECTED</span>
              </div>
              <div className="profile-detail-row">
                <span>Member Since</span>
                <span>Not available</span>
              </div>
              <div className="profile-detail-row">
                <span>Home Atlas</span>
                <span>Not available</span>
              </div>
            </div>
          </section>

          <section className="profile-card">
            <span className="customer-eyebrow">RESERVATIONS</span>
            <h2>My Bookings</h2>
            <p className="profile-booking-copy">Booking history is not connected; no reservation count or history is available.</p>
            <Link className="customer-primary-link" to="/my-bookings">
              Open My Bookings <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </section>
        </aside>

        <div className="profile-sections">
          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Profile Information</h2>
            </div>
            <p className="profile-section-description">No existing profile values are loaded. Valid edits are previewed locally and are not persisted.</p>

            {profileMessage && (
              <div className="profile-alert" role="status">
                <Info size={16} aria-hidden="true" />
                <span>{profileMessage}</span>
              </div>
            )}

            <form className="profile-form" noValidate onSubmit={handleProfileSubmit}>
              <div className="profile-field">
                <label htmlFor="profile-name">Full Name</label>
                <input
                  className="profile-input"
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  aria-invalid={Boolean(profileErrors.name)}
                  aria-describedby={profileErrors.name ? 'profile-name-error' : undefined}
                  onChange={(event) => {
                    setName(event.target.value)
                    setProfileErrors((current) => ({ ...current, name: undefined }))
                    setProfileMessage(null)
                  }}
                />
                {profileErrors.name && <span className="profile-field-error" id="profile-name-error">{profileErrors.name}</span>}
              </div>

              <div className="profile-field">
                <label htmlFor="profile-email">Email Address</label>
                <input
                  className="profile-input"
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={Boolean(profileErrors.email)}
                  aria-describedby={profileErrors.email ? 'profile-email-error' : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setProfileErrors((current) => ({ ...current, email: undefined }))
                    setProfileMessage(null)
                  }}
                />
                {profileErrors.email && <span className="profile-field-error" id="profile-email-error">{profileErrors.email}</span>}
              </div>

              <div className="profile-form-actions">
                <button className="profile-action-button" type="submit">Preview Profile Changes</button>
              </div>
            </form>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Account Preferences</h2>
            </div>
            <p className="profile-section-description">Preference values are not loaded. You can preview toggles here, but changes will not be saved.</p>
            <div className="profile-preferences">
              <label className="profile-preference">
                <span className="profile-preference-copy">
                  <strong>Booking &amp; Schedule Alerts</strong>
                  <span>Receive email confirmations and event start reminders.</span>
                </span>
                <input
                  type="checkbox"
                  checked={preferences.bookingAlerts}
                  onChange={(event) => handlePreferenceChange('bookingAlerts', event.target.checked)}
                />
              </label>
              <label className="profile-preference">
                <span className="profile-preference-copy">
                  <strong>Weekly Atlas Dispatch</strong>
                  <span>Curated cultural highlights for your selected city edition.</span>
                </span>
                <input
                  type="checkbox"
                  checked={preferences.atlasDispatch}
                  onChange={(event) => handlePreferenceChange('atlasDispatch', event.target.checked)}
                />
              </label>
            </div>
            {preferenceMessage && (
              <div className="profile-alert" role="status">
                <Info size={16} aria-hidden="true" />
                <span>{preferenceMessage}</span>
              </div>
            )}
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Change Password</h2>
            </div>
            <p className="profile-section-description">Password updates are unavailable until account services are connected.</p>

            {passwordMessage && (
              <div className={`profile-alert${passwordMessage.kind === 'error' ? ' profile-alert-error' : ''}`} role="status">
                <Info size={16} aria-hidden="true" />
                <span>{passwordMessage.text}</span>
              </div>
            )}

            <form className="profile-password-form" noValidate onSubmit={handlePasswordSubmit}>
              <div className="profile-field">
                <label htmlFor="password-current">Current Password</label>
                <input
                  className="profile-input"
                  id="password-current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  aria-invalid={Boolean(passwordErrors.current)}
                  aria-describedby={passwordErrors.current ? 'password-current-error' : undefined}
                  onChange={(event) => {
                    setCurrentPassword(event.target.value)
                    setPasswordErrors((current) => ({ ...current, current: undefined }))
                  }}
                />
                {passwordErrors.current && <span className="profile-field-error" id="password-current-error">{passwordErrors.current}</span>}
              </div>

              <div className="profile-field">
                <label htmlFor="password-new">New Password</label>
                <input
                  className="profile-input"
                  id="password-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  aria-invalid={Boolean(passwordErrors.next)}
                  aria-describedby={passwordErrors.next ? 'password-new-error' : undefined}
                  onChange={(event) => {
                    setNewPassword(event.target.value)
                    setPasswordErrors((current) => ({ ...current, next: undefined }))
                  }}
                />
                {passwordErrors.next && <span className="profile-field-error" id="password-new-error">{passwordErrors.next}</span>}
              </div>

              <div className="profile-field">
                <label htmlFor="password-confirm">Confirm Password</label>
                <input
                  className="profile-input"
                  id="password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  aria-invalid={Boolean(passwordErrors.confirm)}
                  aria-describedby={passwordErrors.confirm ? 'password-confirm-error' : undefined}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    setPasswordErrors((current) => ({ ...current, confirm: undefined }))
                  }}
                />
                {passwordErrors.confirm && <span className="profile-field-error" id="password-confirm-error">{passwordErrors.confirm}</span>}
              </div>

              <div className="profile-form-actions">
                <button className="profile-action-button profile-action-secondary" type="submit">
                  <LockKeyhole size={15} aria-hidden="true" />
                  Preview Password Change
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      <div className="profile-contact-note">
        <CalendarDays size={15} aria-hidden="true" />
        <span><MapPin size={14} aria-hidden="true" /> Profile, booking, and account services are not connected in this preview.</span>
      </div>
    </CustomerAreaLayout>
  )
}

export default CustomerProfile
