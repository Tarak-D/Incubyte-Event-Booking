import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createEvent, type EventWritePayload } from './api/events'
import { getApiErrorMessage } from './api/client'
import { formatCurrency } from './utils/currency'
import AdminLayout from './AdminLayout'

type EventCategory = 'Music' | 'Arts' | 'Technology' | 'Theatre' | 'Sports'

interface PublishDraft {
  title: string
  code: string
  category: EventCategory | ''
  venue: string
  date: string
  startTime: string
  price: string
  availableSeats: string
}

type PublishField = keyof PublishDraft
type PublishErrors = Partial<Record<PublishField, string>>

const emptyDraft: PublishDraft = {
  title: '',
  code: '',
  category: '',
  venue: '',
  date: '',
  startTime: '',
  price: '',
  availableSeats: '',
}

const categories: EventCategory[] = ['Music', 'Arts', 'Technology', 'Theatre', 'Sports']
const maximumAvailableSeats = 2_147_483_647

function isValidDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false

  const year = Number(match[1])
  if (year < 1) return false
  const date = new Date(`${value}T00:00:00.000Z`)

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function validateDraft(draft: PublishDraft, now = Date.now()): PublishErrors {
  const errors: PublishErrors = {}
  const code = draft.code.trim().toUpperCase()
  const title = draft.title.trim()
  const category = draft.category.trim()
  const venue = draft.venue.trim()
  const priceValue = draft.price.trim()
  const price = priceValue ? Number(priceValue) : Number.NaN
  const availableSeatsValue = draft.availableSeats.trim()
  const availableSeats = availableSeatsValue ? Number(availableSeatsValue) : Number.NaN

  if (!title) {
    errors.title = 'Enter an event title.'
  } else if (title.length > 200) {
    errors.title = 'Event title must be 200 characters or fewer.'
  }
  if (!code) {
    errors.code = 'Enter a unique event code.'
  } else if (!/^[A-Z0-9_-]{3,50}$/.test(code)) {
    errors.code = 'Event code must be 3–50 letters, numbers, underscores, or hyphens.'
  }
  if (!category) {
    errors.category = 'Select a category.'
  } else if (category.length > 80) {
    errors.category = 'Category must be 80 characters or fewer.'
  }
  if (!venue) {
    errors.venue = 'Enter a venue name.'
  } else if (venue.length > 200) {
    errors.venue = 'Venue name must be 200 characters or fewer.'
  }

  if (!draft.date) {
    errors.date = 'Select an event date.'
  } else if (!isValidDate(draft.date)) {
    errors.date = 'Enter a valid calendar date.'
  }

  if (!draft.startTime) {
    errors.startTime = 'Select an event start time.'
  } else if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(draft.startTime)) {
    errors.startTime = 'Enter a valid start time.'
  }

  if (!errors.date && !errors.startTime) {
    const eventTimestamp = new Date(`${draft.date}T${draft.startTime}`).getTime()
    if (eventTimestamp <= now) errors.startTime = 'Choose a future event date and time.'
  }

  if (
    !priceValue ||
    !/^\d+(?:\.\d{1,2})?$/.test(priceValue) ||
    !Number.isFinite(price) ||
    price <= 0 ||
    price > 9_999_999_999.99
  ) {
    errors.price = 'Enter a valid ticket price greater than zero.'
  }
  if (
    !availableSeatsValue ||
    !Number.isSafeInteger(availableSeats) ||
    availableSeats < 0 ||
    availableSeats > maximumAvailableSeats
  ) {
    errors.availableSeats = 'Enter a whole number of available seats from 0 to 2,147,483,647.'
  }

  return errors
}

function formatPrice(value: string) {
  const price = Number(value)
  if (!value.trim() || !Number.isFinite(price) || price <= 0) return '—'

  return formatCurrency(price)
}

function AdminPublishEvent() {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<PublishDraft>(emptyDraft)
  const [errors, setErrors] = useState<PublishErrors>({})
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField<Field extends PublishField>(field: Field, value: PublishDraft[Field]) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function submitPublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return
    const validationErrors = validateDraft(draft)
    setErrors(validationErrors)
    setApiError('')

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    const payload: EventWritePayload = {
      event_code: draft.code.trim().toUpperCase(),
      name: draft.title.trim(),
      venue: draft.venue.trim(),
      category: draft.category,
      event_datetime: new Date(`${draft.date}T${draft.startTime}`).toISOString(),
      ticket_price: Number(draft.price).toFixed(2),
      available_seats: Number(draft.availableSeats),
    }

    setIsSubmitting(true)
    try {
      const created = await createEvent(payload)
      navigate('/admin/events', {
        state: { notice: `${created.event_code} was published to Eventra.` },
      })
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'The event could not be published.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  function fieldError(field: PublishField) {
    return errors[field] ? `${field}-error` : undefined
  }

  return (
    <AdminLayout
      activePage="publish"
      title="Publishing Workspace"
      headerAction={
        <Link className="admin-publish-back-link" to="/admin/events">
          ← Inventory
        </Link>
      }
    >
      {apiError && <div className="admin-notice admin-publish-feedback" role="alert">{apiError}</div>}

      <div className="admin-publish-grid">
        <form className="admin-publish-form" noValidate onSubmit={submitPublish}>
          <section className="admin-publish-section" aria-labelledby="publish-identity-heading">
            <div className="admin-publish-section-heading">
              <h2 id="publish-identity-heading">01 · Event Identity</h2>
              <span>Required</span>
            </div>

            <div className="admin-publish-fields admin-publish-identity-fields">
              <label className="admin-publish-field admin-publish-title-field" htmlFor="publish-title">
                <span>Event Title *</span>
                <input
                  id="publish-title"
                  type="text"
                  autoComplete="off"
                  required
                  value={draft.title}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={fieldError('title')}
                  placeholder="Enter an event title"
                  onChange={(event) => updateField('title', event.target.value)}
                />
                {errors.title && <small id="title-error">{errors.title}</small>}
              </label>

              <label className="admin-publish-field" htmlFor="publish-code">
                <span>Unique Code *</span>
                <input
                  id="publish-code"
                  type="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  required
                  value={draft.code}
                  aria-invalid={Boolean(errors.code)}
                  aria-describedby={fieldError('code')}
                  placeholder="EVT-YYYY-000"
                  onChange={(event) => updateField('code', event.target.value)}
                />
                {errors.code && <small id="code-error">{errors.code}</small>}
              </label>
            </div>

            <div className="admin-publish-fields admin-publish-two-fields">
              <label className="admin-publish-field" htmlFor="publish-category">
                <span>Category *</span>
                <select
                  id="publish-category"
                  required
                  value={draft.category}
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={fieldError('category')}
                  onChange={(event) => {
                    const category = categories.find((item) => item === event.target.value) ?? ''
                    updateField('category', category)
                  }}
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => <option value={category} key={category}>{category}</option>)}
                </select>
                {errors.category && <small id="category-error">{errors.category}</small>}
              </label>

            </div>
          </section>

          <section className="admin-publish-section" aria-labelledby="publish-schedule-heading">
            <div className="admin-publish-section-heading">
              <h2 id="publish-schedule-heading">02 · Schedule &amp; Venue</h2>
              <span>Local timezone</span>
            </div>

            <div className="admin-publish-fields">
              <label className="admin-publish-field" htmlFor="publish-venue">
                <span>Venue Name *</span>
                <input
                  id="publish-venue"
                  type="text"
                  required
                  value={draft.venue}
                  aria-invalid={Boolean(errors.venue)}
                  aria-describedby={fieldError('venue')}
                  placeholder="Enter a venue"
                  onChange={(event) => updateField('venue', event.target.value)}
                />
                {errors.venue && <small id="venue-error">{errors.venue}</small>}
              </label>
            </div>

            <div className="admin-publish-fields admin-publish-two-fields">
              <label className="admin-publish-field" htmlFor="publish-date">
                <span>Event Date *</span>
                <input
                  id="publish-date"
                  type="date"
                  required
                  value={draft.date}
                  aria-invalid={Boolean(errors.date)}
                  aria-describedby={fieldError('date')}
                  onChange={(event) => updateField('date', event.target.value)}
                />
                {errors.date && <small id="date-error">{errors.date}</small>}
              </label>

              <label className="admin-publish-field" htmlFor="publish-start-time">
                <span>Start Time (local) *</span>
                <input
                  id="publish-start-time"
                  type="time"
                  required
                  value={draft.startTime}
                  aria-invalid={Boolean(errors.startTime)}
                  aria-describedby={fieldError('startTime')}
                  onChange={(event) => updateField('startTime', event.target.value)}
                />
                {errors.startTime && <small id="startTime-error">{errors.startTime}</small>}
              </label>
            </div>
          </section>

          <section className="admin-publish-section admin-publish-pricing" aria-labelledby="publish-pricing-heading">
            <div className="admin-publish-section-heading">
              <h2 id="publish-pricing-heading">03 · Pricing &amp; Available Seats</h2>
              <span>Validation active</span>
            </div>

            <div className="admin-publish-fields admin-publish-two-fields">
              <label className="admin-publish-field" htmlFor="publish-price">
                <span>Ticket Price (₹) *</span>
                <input
                  id="publish-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={draft.price}
                  aria-invalid={Boolean(errors.price)}
                  aria-describedby={fieldError('price')}
                  placeholder="0.00"
                  onChange={(event) => updateField('price', event.target.value)}
                />
                {errors.price && <small id="price-error">{errors.price}</small>}
              </label>

              <label className="admin-publish-field" htmlFor="publish-available-seats">
                <span>Available Seats *</span>
                <input
                  id="publish-available-seats"
                  type="number"
                  min="0"
                  max={maximumAvailableSeats}
                  step="1"
                  required
                  value={draft.availableSeats}
                  aria-invalid={Boolean(errors.availableSeats)}
                  aria-describedby={fieldError('availableSeats')}
                  placeholder="Whole number from 0"
                  onChange={(event) => updateField('availableSeats', event.target.value)}
                />
                {errors.availableSeats && <small id="availableSeats-error">{errors.availableSeats}</small>}
              </label>
            </div>

            {Object.keys(errors).length > 0 && (
              <p className="admin-publish-error-summary" role="alert">
                Please correct the highlighted fields before creating the event.
              </p>
            )}

            <div className="admin-publish-actions">
              <button className="admin-publish-submit-button" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating event…' : 'Create Event'}
              </button>
            </div>
          </section>
        </form>

        <aside className="admin-publish-preview-column" aria-label="Event details preview">
          <div className="admin-publish-preview-heading">
            <span>Event Details</span>
            <span>Supported Eventra fields</span>
          </div>
          <article className="admin-publish-preview-card">
            <div className="admin-publish-preview-body">
              <div>
                <span className="admin-publish-preview-code">{draft.code.trim().toUpperCase() || 'EVENT CODE'}</span>
                <h2>{draft.title.trim() || 'Event title preview'}</h2>
                <p>{draft.venue.trim() || 'Venue'}</p>
              </div>
              <div className="admin-publish-preview-details">
                <div>
                  <span>Category</span>
                  <strong>{draft.category || '—'}</strong>
                </div>
                <div>
                  <span>Event date and time</span>
                  <strong>{draft.date || 'Date TBD'} · {draft.startTime || '--:--'}</strong>
                </div>
                <div>
                  <span>Ticket</span>
                  <strong>{formatPrice(draft.price)}</strong>
                </div>
                <div>
                  <span>Available seats</span>
                  <strong>{draft.availableSeats || '—'}</strong>
                </div>
              </div>
              <p className="admin-publish-preview-disclaimer">Only these supported fields are saved to the backend.</p>
            </div>
          </article>
        </aside>
      </div>
    </AdminLayout>
  )
}

export default AdminPublishEvent
