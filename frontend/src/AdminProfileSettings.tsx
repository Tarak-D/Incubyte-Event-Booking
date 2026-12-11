import { useState, type FormEvent } from 'react'
import { Info, LockKeyhole, Settings2, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AdminLayout from './AdminLayout'

const cityEditions = [
  { value: 'london', label: 'London Edition (51.5072° N, 0.1276° W)' },
  { value: 'berlin', label: 'Berlin Edition (52.5200° N, 13.4050° E)' },
  { value: 'tokyo', label: 'Tokyo Edition (35.6762° N, 139.6503° E)' },
]

function AdminProfileSettings() {
  const [nameDraft, setNameDraft] = useState('')
  const [emailDraft, setEmailDraft] = useState('')
  const [cityEdition, setCityEdition] = useState(cityEditions[0].value)
  const [lowCapacityWarnings, setLowCapacityWarnings] = useState(true)
  const [cancellationFeed, setCancellationFeed] = useState(true)
  const [profileNotice, setProfileNotice] = useState('')

  function previewProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileNotice('Preview only — not saved.')
  }

  return (
    <AdminLayout
      activePage="settings"
      title="Profile & Studio Settings"
      headerAction={<span className="admin-settings-header-note">Operator preferences · preview only</span>}
    >
      <div className="admin-profile-settings-grid">
        <div className="admin-profile-settings-main">
          <section className="admin-profile-settings-section" aria-labelledby="operator-identity-heading">
            <div className="admin-profile-section-heading">
              <h2 id="operator-identity-heading">01 · Operator Identity</h2>
              <span>Identity unavailable</span>
            </div>
            <p className="admin-profile-section-note">
              No authenticated administrator identity is connected. These blank fields are local preview drafts only.
            </p>

            <form className="admin-profile-form" onSubmit={previewProfile}>
              <div className="admin-profile-fields">
                <label className="admin-profile-field">
                  <span>Administrator Name</span>
                  <input
                    type="text"
                    autoComplete="off"
                    placeholder="Name for preview only"
                    value={nameDraft}
                    onChange={(event) => {
                      setNameDraft(event.target.value)
                      setProfileNotice('')
                    }}
                  />
                </label>
                <label className="admin-profile-field">
                  <span>Operations Email</span>
                  <input
                    type="email"
                    autoComplete="off"
                    placeholder="Email for preview only"
                    value={emailDraft}
                    onChange={(event) => {
                      setEmailDraft(event.target.value)
                      setProfileNotice('')
                    }}
                  />
                </label>
              </div>

              <div className="admin-profile-fields">
                <label className="admin-profile-field">
                  <span>City Edition · Local Preview</span>
                  <select
                    aria-label="City edition preview"
                    value={cityEdition}
                    onChange={(event) => setCityEdition(event.target.value)}
                  >
                    {cityEditions.map((edition) => (
                      <option value={edition.value} key={edition.value}>{edition.label}</option>
                    ))}
                  </select>
                </label>
                <div className="admin-profile-field">
                  <span>Provisioned Role</span>
                  <div className="admin-profile-unavailable-value">Not verified</div>
                </div>
              </div>

              <div className="admin-profile-form-actions">
                {profileNotice && <span role="status">{profileNotice}</span>}
                <button type="submit">Preview Profile Changes</button>
              </div>
            </form>
          </section>

          <section className="admin-profile-settings-section" aria-labelledby="studio-alerts-heading">
            <div className="admin-profile-section-heading">
              <h2 id="studio-alerts-heading">02 · Studio Alert Preferences</h2>
              <span>Preview only</span>
            </div>
            <p className="admin-profile-section-note">
              These controls update local preview state only. They are not saved and do not send notifications.
            </p>

            <div className="admin-profile-preference-list">
              <label className="admin-profile-preference">
                <span>
                  <strong>Low-Capacity Seat Warnings</strong>
                  <small>Preview the preference for low-capacity indicators in City Pulse.</small>
                </span>
                <input
                  type="checkbox"
                  aria-label="Low-Capacity Seat Warnings preview"
                  checked={lowCapacityWarnings}
                  onChange={(event) => setLowCapacityWarnings(event.target.checked)}
                />
              </label>
              <label className="admin-profile-preference">
                <span>
                  <strong>Cancellation &amp; Seat Restoration Feed</strong>
                  <small>Preview the preference for cancellation activity in the booking timeline.</small>
                </span>
                <input
                  type="checkbox"
                  aria-label="Cancellation & Seat Restoration Feed preview"
                  checked={cancellationFeed}
                  onChange={(event) => setCancellationFeed(event.target.checked)}
                />
              </label>
            </div>
          </section>

          <section className="admin-profile-settings-section admin-profile-security" aria-labelledby="security-password-heading">
            <div className="admin-profile-section-heading">
              <h2 id="security-password-heading">03 · Security &amp; Password</h2>
              <span>Unavailable</span>
            </div>
            <div className="admin-profile-security-notice">
              <LockKeyhole size={19} aria-hidden="true" />
              <div>
                <strong>Password changes are unavailable</strong>
                <p>Authentication is not connected. No password is requested, collected, or changed in this preview.</p>
              </div>
            </div>
            <button className="admin-profile-disabled-button" type="button" disabled>
              Update Password
            </button>
          </section>
        </div>

        <section className="admin-panel admin-profile-access-card" aria-label="Access summary">
          <div className="admin-profile-access-heading">
            <div className="admin-profile-avatar" aria-hidden="true">
              <UserRound size={23} />
            </div>
            <div>
              <span className="admin-profile-eyebrow">ACCOUNT STATUS</span>
              <h2>Identity unavailable</h2>
            </div>
          </div>

          <div className="admin-profile-access-list">
            <div>
              <span><ShieldCheck size={14} aria-hidden="true" /> Identity</span>
              <strong>Unavailable</strong>
            </div>
            <div>
              <span><ShieldCheck size={14} aria-hidden="true" /> Role</span>
              <strong>Not verified</strong>
            </div>
            <div>
              <span><ShieldCheck size={14} aria-hidden="true" /> Permissions</span>
              <strong>Not verified</strong>
            </div>
            <div>
              <span><Settings2 size={14} aria-hidden="true" /> City edition</span>
              <strong>Local preview only</strong>
            </div>
          </div>

          <div className="admin-profile-access-notice">
            <Info size={16} aria-hidden="true" />
            <p>Authentication and administrator access are not connected. No account or permission changes can be made.</p>
          </div>

          <Link className="admin-profile-return-link" to="/admin">
            <span>Return to City Operations</span>
            <span aria-hidden="true">→</span>
          </Link>
        </section>
      </div>
    </AdminLayout>
  )
}

export default AdminProfileSettings
