import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createEvent, type EventWritePayload } from './api/events'
import { getApiErrorMessage } from './api/client'
import AdminLayout from './AdminLayout'

type EventCategory = 'Music' | 'Arts' | 'Technology' | 'Theatre' | 'Sports'

interface PublishDraft {
  title: string
  code: string
  category: EventCategory | ''
  image: string
  description: string
  venue: string
  address: string
  date: string
  startTime: string
  endTime: string
  price: string
  capacity: string
}

type PublishField = keyof PublishDraft
type PublishErrors = Partial<Record<PublishField, string>>

const emptyDraft: PublishDraft = {
  title: '',
  code: '',
  category: '',
  image: '',
  description: '',
  venue: '',
  address: '',
  date: '',
  startTime: '',
  endTime: '',
  price: '',
  capacity: '',
}

const categories: EventCategory[] = ['Music', 'Arts', 'Technology', 'Theatre', 'Sports']

const imageOptions = [
  { value: '/assets/images/featured_symphony.jpg', label: 'Barbican Symphony Hall' },
  { value: '/assets/images/event_art_pavilion.jpg', label: 'Analog Light Pavilion' },
  { value: '/assets/images/event_jazz_underground.jpg', label: 'Underground Jazz Club' },
  { value: '/assets/images/event_tech_summit.jpg', label: 'Systems & Cinema Forum' },
  { value: '/assets/images/event_theatre_stage.jpg', label: 'Chamber Theatre Stage' },
  { value: '/assets/images/event_night_marathon.jpg', label: 'Thames Midnight Run' },
]

function isValidDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false

  const year = Number(match[1])
  if (year < 1) return false
  const date = new Date(`${value}T00:00:00.000Z`)

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function timeInMinutes(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (!match) return undefined

  return Number(match[1]) * 60 + Number(match[2])
}

function validateDraft(draft: PublishDraft): PublishErrors {
  const errors: PublishErrors = {}
  const code = draft.code.trim().toUpperCase()
  const price = draft.price.trim() ? Number(draft.price) : Number.NaN
  const capacity = draft.capacity.trim() ? Number(draft.capacity) : Number.NaN
  const startTime = timeInMinutes(draft.startTime)
  const endTime = timeInMinutes(draft.endTime)

  if (!draft.title.trim()) errors.title = 'Enter an event title.'
  if (!code) {
    errors.code = 'Enter a unique event code.'
  }
  if (!draft.category) errors.category = 'Select a category.'
  if (!draft.image) errors.image = 'Select editorial photography.'
  if (!draft.description.trim()) errors.description = 'Enter an editorial description.'
  if (!draft.venue.trim()) errors.venue = 'Enter a venue name.'
  if (!draft.address.trim()) errors.address = 'Enter an address or district.'

  if (!draft.date) {
    errors.date = 'Select an event date.'
  } else if (!isValidDate(draft.date)) {
    errors.date = 'Enter a valid calendar date.'
  }

  if (!draft.startTime) {
    errors.startTime = 'Select a start time.'
  } else if (startTime === undefined) {
    errors.startTime = 'Enter a valid start time.'
  }
  if (!draft.endTime) {
    errors.endTime = 'Select an end time.'
  } else if (endTime === undefined) {
    errors.endTime = 'Enter a valid end time.'
  } else if (startTime !== undefined && endTime <= startTime) {
    errors.endTime = 'End time must be after the start time.'
  }

  if (!draft.price.trim() || !Number.isFinite(price) || price <= 0) {
    errors.price = 'Enter a valid ticket price greater than zero.'
  }
  if (!draft.capacity.trim() || !Number.isSafeInteger(capacity) || capacity <= 0) {
    errors.capacity = 'Enter a positive whole-number seat capacity.'
  }

  return errors
}

function formatPrice(value: string) {
  const price = Number(value)
  if (!value.trim() || !Number.isFinite(price) || price <= 0) return '—'

  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function AdminPublishEvent() {
  const [draft, setDraft] = useState<PublishDraft>(emptyDraft)
  const [errors, setErrors] = useState<PublishErrors>({})
  const [feedback, setFeedback] = useState('')
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const selectedImage = imageOptions.find((image) => image.value === draft.image)

  function updateField<Field extends PublishField>(field: Field, value: PublishDraft[Field]) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setFeedback('')
  }

  async function submitPublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors = validateDraft(draft)
    setErrors(validationErrors)
    setApiError('')

    if (Object.keys(validationErrors).length > 0) {
      setFeedback('')
      return
    }

    const payload: EventWritePayload = {
      event_code: draft.code.trim().toUpperCase(),
      name: draft.title.trim(),
      venue: draft.venue.trim(),
      category: draft.category,
      event_datetime: new Date(`${draft.date}T${draft.startTime}`).toISOString(),
      ticket_price: draft.price,
      available_seats: Number(draft.capacity),
    }

    setIsSubmitting(true)
    try {
      const created = await createEvent(payload)
      setFeedback(`${created.event_code} was published to Eventra.`)
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'The event could not be published.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  function previewDraft() {
    setErrors({})
    setApiError('')
    setFeedback('Draft preview only. No draft or event has been saved; these values remain in this page only.')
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
      {feedback && (
        <div className="admin-notice admin-publish-feedback" role="status">
          <span>{feedback}</span>
          <Link to="/admin/events">View Inventory</Link>
        </div>
      )}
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

              <label className="admin-publish-field" htmlFor="publish-image">
                <span>Editorial Photography *</span>
                <select
                  id="publish-image"
                  required
                  value={draft.image}
                  aria-invalid={Boolean(errors.image)}
                  aria-describedby={fieldError('image')}
                  onChange={(event) => updateField('image', event.target.value)}
                >
                  <option value="">Select local photography</option>
                  {imageOptions.map((image) => (
                    <option value={image.value} key={image.value}>{image.label}</option>
                  ))}
                </select>
                {errors.image && <small id="image-error">{errors.image}</small>}
              </label>
            </div>

            <label className="admin-publish-field" htmlFor="publish-description">
              <span>Editorial Description *</span>
              <textarea
                id="publish-description"
                rows={3}
                required
                value={draft.description}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={fieldError('description')}
                placeholder="Describe the atmosphere, curation, and why it belongs on the city atlas..."
                onChange={(event) => updateField('description', event.target.value)}
              />
              {errors.description && <small id="description-error">{errors.description}</small>}
            </label>
          </section>

          <section className="admin-publish-section" aria-labelledby="publish-schedule-heading">
            <div className="admin-publish-section-heading">
              <h2 id="publish-schedule-heading">02 · Schedule &amp; Coordinates</h2>
              <span>London Atlas</span>
            </div>

            <div className="admin-publish-fields admin-publish-two-fields">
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

              <label className="admin-publish-field" htmlFor="publish-address">
                <span>Address / District *</span>
                <input
                  id="publish-address"
                  type="text"
                  required
                  value={draft.address}
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={fieldError('address')}
                  placeholder="Enter an address or district"
                  onChange={(event) => updateField('address', event.target.value)}
                />
                {errors.address && <small id="address-error">{errors.address}</small>}
              </label>
            </div>

            <div className="admin-publish-fields admin-publish-three-fields">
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
                <span>Start Time *</span>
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

              <label className="admin-publish-field" htmlFor="publish-end-time">
                <span>End Time *</span>
                <input
                  id="publish-end-time"
                  type="time"
                  required
                  value={draft.endTime}
                  aria-invalid={Boolean(errors.endTime)}
                  aria-describedby={fieldError('endTime')}
                  onChange={(event) => updateField('endTime', event.target.value)}
                />
                {errors.endTime && <small id="endTime-error">{errors.endTime}</small>}
              </label>
            </div>
          </section>

          <section className="admin-publish-section admin-publish-pricing" aria-labelledby="publish-pricing-heading">
            <div className="admin-publish-section-heading">
              <h2 id="publish-pricing-heading">03 · Pricing &amp; Seat Capacity</h2>
              <span>Validation active</span>
            </div>

            <div className="admin-publish-fields admin-publish-two-fields">
              <label className="admin-publish-field" htmlFor="publish-price">
                <span>Ticket Price ($) *</span>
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

              <label className="admin-publish-field" htmlFor="publish-capacity">
                <span>Total Seat Capacity *</span>
                <input
                  id="publish-capacity"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.capacity}
                  aria-invalid={Boolean(errors.capacity)}
                  aria-describedby={fieldError('capacity')}
                  placeholder="Whole number"
                  onChange={(event) => updateField('capacity', event.target.value)}
                />
                {errors.capacity && <small id="capacity-error">{errors.capacity}</small>}
              </label>
            </div>

            {Object.keys(errors).length > 0 && (
              <p className="admin-publish-error-summary" role="alert">
                Please correct the highlighted fields before previewing publication.
              </p>
            )}

            <div className="admin-publish-actions">
              <button className="admin-publish-draft-button" type="button" onClick={previewDraft}>
                Save as Draft
              </button>
              <button className="admin-publish-submit-button" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Publishing…' : 'Publish to City Atlas'}
              </button>
            </div>
          </section>
        </form>

        <aside className="admin-publish-preview-column" aria-label="Local event preview">
          <div className="admin-publish-preview-heading">
            <span>Local Atlas Preview</span>
            <span>Local form preview · not published</span>
          </div>
          <article className="admin-publish-preview-card">
            <div className="admin-publish-preview-image">
              {selectedImage ? (
                <img src={selectedImage.value} alt={`${selectedImage.label} selected for the event preview`} />
              ) : (
                <span className="admin-publish-image-placeholder">Select editorial photography</span>
              )}
              <span className="admin-publish-preview-category">{draft.category || 'CATEGORY'}</span>
              <span className="admin-publish-preview-capacity">
                {draft.capacity && Number.isSafeInteger(Number(draft.capacity)) && Number(draft.capacity) > 0
                  ? `${draft.capacity} SEATS`
                  : 'SEATS'}
              </span>
            </div>
            <div className="admin-publish-preview-body">
              <div>
                <span className="admin-publish-preview-code">{draft.code.trim().toUpperCase() || 'EVENT CODE'}</span>
                <h2>{draft.title.trim() || 'Event title preview'}</h2>
                <p>{draft.venue.trim() || 'Venue'} · {draft.address.trim() || 'Address / District'}</p>
              </div>
              <p className="admin-publish-preview-description">
                {draft.description.trim() || 'Editorial description preview'}
              </p>
              <div className="admin-publish-preview-details">
                <div>
                  <span>Schedule</span>
                  <strong>
                    {draft.date || 'Date TBD'}
                    {' · '}
                    {draft.startTime || '--:--'}
                    {draft.endTime ? `–${draft.endTime}` : ''}
                  </strong>
                </div>
                <div>
                  <span>Ticket</span>
                  <strong>{formatPrice(draft.price)}</strong>
                </div>
              </div>
              <p className="admin-publish-preview-disclaimer">This local preview does not represent backend-stored editorial details.</p>
              <p className="admin-publish-preview-disclaimer">
                Only code, title, category, venue, start time, price, and available seats are sent to the API.
                Image, description, address, and end time remain local preview fields.
              </p>
            </div>
          </article>
        </aside>
      </div>
    </AdminLayout>
  )
}

export default AdminPublishEvent
