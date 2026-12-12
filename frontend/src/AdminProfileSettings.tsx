import { useEffect, useState } from 'react'
import { Info, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import { getApiErrorMessage } from './api/client'
import { getCurrentUser, type CurrentUser } from './api/auth'

function formatAccountCreationDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(date)
}

function AdminProfileSettings() {
  const [profile, setProfile] = useState<CurrentUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((currentUser) => {
        if (!active) return
        if (currentUser.role !== 'ADMIN') {
          setProfile(null)
          setApiError('This account does not have administrator access.')
          return
        }
        setProfile(currentUser)
      })
      .catch((error: unknown) => {
        if (active) setApiError(getApiErrorMessage(error, 'Administrator profile could not be loaded.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [retryCount])

  function retry() {
    setIsLoading(true)
    setApiError('')
    setRetryCount((current) => current + 1)
  }

  return (
    <AdminLayout
      activePage="settings"
      title="Profile & Studio Settings"
      headerAction={<span className="admin-settings-header-note">Administrator account · read only</span>}
    >
      <div className={`admin-profile-settings-grid${profile ? '' : ' admin-profile-settings-grid-single'}`}>
        <div className="admin-profile-settings-main">
          {isLoading ? (
            <section className="admin-profile-settings-section admin-profile-load-state" role="status">
              <UserRound size={22} aria-hidden="true" />
              <h2>Loading administrator profile</h2>
            </section>
          ) : apiError ? (
            <section className="admin-profile-settings-section admin-profile-load-state" role="alert">
              <Info size={22} aria-hidden="true" />
              <h2>Administrator profile unavailable</h2>
              <p>{apiError}</p>
              <button className="admin-profile-retry" type="button" onClick={retry}>
                Retry
              </button>
            </section>
          ) : profile ? (
            <>
              <section className="admin-profile-settings-section" aria-labelledby="operator-identity-heading">
                <div className="admin-profile-section-heading">
                  <h2 id="operator-identity-heading">01 · Administrator Identity</h2>
                  <span>Verified · read only</span>
                </div>
                <p className="admin-profile-section-note">
                  Account information is loaded from the authenticated Eventra profile endpoint.
                </p>

                <div className="admin-profile-identity-card">
                  <div className="admin-profile-avatar" aria-hidden="true">
                    <UserRound size={23} />
                  </div>
                  <div>
                    <h3>{profile.name}</h3>
                    <p>{profile.email}</p>
                  </div>
                </div>

                <div className="admin-profile-fields">
                  <div className="admin-profile-field">
                    <span>Role</span>
                    <div className="admin-profile-value">{profile.role}</div>
                  </div>
                  <div className="admin-profile-field">
                    <span>Account created</span>
                    <time className="admin-profile-value" dateTime={profile.created_at}>
                      {formatAccountCreationDate(profile.created_at)}
                    </time>
                  </div>
                </div>
              </section>

              <section className="admin-profile-settings-section admin-profile-security" aria-labelledby="security-password-heading">
                <div className="admin-profile-section-heading">
                  <h2 id="security-password-heading">02 · Security &amp; Password</h2>
                  <span>Unavailable</span>
                </div>
                <div className="admin-profile-security-notice">
                  <LockKeyhole size={19} aria-hidden="true" />
                  <div>
                    <strong>Password management is unavailable</strong>
                    <p>No secure password-management endpoint is currently provided.</p>
                  </div>
                </div>
                <button className="admin-profile-disabled-button" type="button" disabled>
                  Update Password
                </button>
              </section>
            </>
          ) : null}
        </div>

        {profile && (
          <section className="admin-panel admin-profile-access-card" aria-label="Administrator account summary">
            <div className="admin-profile-access-heading">
              <div className="admin-profile-avatar" aria-hidden="true">
                <ShieldCheck size={23} />
              </div>
              <div>
                <span className="admin-profile-eyebrow">AUTHENTICATED ROLE</span>
                <h2>{profile.role}</h2>
              </div>
            </div>

            <div className="admin-profile-access-notice">
              <Info size={16} aria-hidden="true" />
              <p>
                Profile edits and account preferences are unavailable because the backend does not provide persistence for them.
              </p>
            </div>

            <Link className="admin-profile-return-link" to="/admin">
              <span>Return to City Operations</span>
              <span aria-hidden="true">→</span>
            </Link>
          </section>
        )}
      </div>
    </AdminLayout>
  )
}

export default AdminProfileSettings
