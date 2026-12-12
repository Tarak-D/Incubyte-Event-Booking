import { useEffect, useState } from 'react'
import { ArrowRight, Info, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from './api/client'
import { getCurrentUser, type CurrentUser } from './api/auth'
import { listMyBookings, type Booking } from './api/bookings'
import { formatCurrency } from './utils/currency'
import { useAuth } from './auth/useAuth'
import CustomerAreaLayout from './CustomerAreaLayout'

function CustomerProfile() {
  const { session } = useAuth()
  const [profile, setProfile] = useState<CurrentUser | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState('')
  const [profileRetryCount, setProfileRetryCount] = useState(0)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [bookingsLoading, setBookingsLoading] = useState(true)
  const [bookingsError, setBookingsError] = useState('')
  const [bookingsRetryCount, setBookingsRetryCount] = useState(0)

  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((result) => {
        if (!active) return
        setProfile(result)
      })
      .catch((requestError: unknown) => {
        if (active) setProfileError(getApiErrorMessage(requestError, 'Account details could not be loaded.'))
      })
      .finally(() => {
        if (active) setProfileLoading(false)
      })

    return () => { active = false }
  }, [profileRetryCount])

  useEffect(() => {
    let active = true
    listMyBookings()
      .then((result) => {
        if (active) setBookings(result)
      })
      .catch((requestError: unknown) => {
        if (active) setBookingsError(getApiErrorMessage(requestError, 'Booking history could not be loaded.'))
      })
      .finally(() => {
        if (active) setBookingsLoading(false)
      })

    return () => { active = false }
  }, [bookingsRetryCount])

  function retryProfile() {
    setProfileError('')
    setProfileLoading(true)
    setProfileRetryCount((count) => count + 1)
  }

  function retryBookings() {
    setBookingsError('')
    setBookingsLoading(true)
    setBookingsRetryCount((count) => count + 1)
  }

  const displayName = profileLoading
    ? 'Loading account details…'
    : profileError
      ? 'Profile details unavailable'
      : profile?.name ?? 'Account details unavailable'
  const displayEmail = profileLoading ? 'Loading profile…' : profileError ? '' : profile?.email ?? ''
  const displayRole = profile?.role === 'CUSTOMER'
    ? 'Customer'
    : profile?.role === 'ADMIN'
      ? 'Administrator'
      : profileLoading
        ? 'Loading…'
        : 'Unavailable'
  const displayId = profile
    ? `${profile.id.slice(0, 8)}…`
    : profileLoading
      ? 'Loading…'
      : 'Unavailable'
  const memberSince = profile
    ? new Date(profile.created_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    : profileLoading
      ? 'Loading…'
      : 'Unavailable'

  return (
    <CustomerAreaLayout activePage="profile">
      <section className="customer-page-heading" aria-labelledby="profile-heading">
        <div className="customer-heading-copy">
          <span className="customer-eyebrow">ACCOUNT PROFILE</span>
          <h1 id="profile-heading">Customer <em>Profile</em></h1>
          <p>Review your authenticated account details and booking history.</p>
        </div>
        {!session && (
          <Link className="customer-secondary-link" to="/sign-in">
            <ShieldCheck size={16} aria-hidden="true" />
            Sign In
          </Link>
        )}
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
            <div className="profile-detail-list">
              <div className="profile-detail-row">
                <span>Account Role</span>
                <span className="profile-role">{displayRole}</span>
              </div>
              <div className="profile-detail-row">
                <span>Customer ID</span>
                <span title={profile?.id}>{displayId}</span>
              </div>
              <div className="profile-detail-row">
                <span>Member Since</span>
                <span>{memberSince}</span>
              </div>
              <div className="profile-detail-row">
                <span>Home Atlas</span>
                <span>Not available</span>
              </div>
            </div>
            {profileLoading && (
              <p className="profile-booking-copy" role="status" aria-label="Profile loading">
                Loading profile details…
              </p>
            )}
            {profileError && (
              <div className="profile-alert profile-alert-error" role="alert" aria-label="Profile details error">
                <Info size={16} aria-hidden="true" />
                <span>{profileError}</span>
                <button className="profile-action-button profile-action-secondary" type="button" onClick={retryProfile}>
                  Retry profile
                </button>
              </div>
            )}
          </section>

          <section className="profile-card">
            <span className="customer-eyebrow">RESERVATIONS</span>
            <h2>My Bookings{!bookingsLoading && !bookingsError ? ` (${bookings.length})` : ''}</h2>
            {bookingsLoading ? (
              <p className="profile-booking-copy" role="status" aria-label="Booking history loading">
                Loading booking history…
              </p>
            ) : bookingsError ? (
              <div className="profile-alert profile-alert-error" role="alert" aria-label="Booking history error">
                <Info size={16} aria-hidden="true" />
                <span>{bookingsError}</span>
                <button className="profile-action-button profile-action-secondary" type="button" onClick={retryBookings}>
                  Retry bookings
                </button>
              </div>
            ) : bookings.length === 0 ? (
              <p className="profile-booking-copy">No bookings yet.</p>
            ) : (
              <ul className="profile-booking-list" aria-label="Customer booking history">
                {bookings.map((booking) => (
                  <li className="profile-booking-item" key={booking.id}>
                    <strong>{booking.event.name}</strong>
                    <span>{booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} · {formatCurrency(booking.total_price)}</span>
                    <small>{booking.status}</small>
                  </li>
                ))}
              </ul>
            )}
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
            <p className="profile-section-description">Profile editing is coming soon.</p>

            <div className="profile-readonly-fields">
              <div className="profile-field">
                <label htmlFor="profile-name">Full Name</label>
                <input
                  className="profile-input"
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  value={profile?.name ?? ''}
                  readOnly
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-email">Email Address</label>
                <input
                  className="profile-input"
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  value={profile?.email ?? ''}
                  readOnly
                />
              </div>
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Account Preferences</h2>
            </div>
            <div className="profile-feature-notice">
              <p>Account preferences are not available yet.</p>
              <span className="profile-coming-soon">Coming Soon</span>
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Change Password</h2>
            </div>
            <div className="profile-feature-notice profile-password-unavailable">
              <span className="profile-lock-icon" aria-hidden="true">
                <LockKeyhole size={18} />
              </span>
              <p>Password management will be available in a future update.</p>
            </div>
          </section>
        </div>
      </div>
    </CustomerAreaLayout>
  )
}

export default CustomerProfile
