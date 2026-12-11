import { useEffect, useState, type ChangeEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getEventById, type EventItem } from './data/events'
import './App.css'
import './EventDetail.css'

function EventDetail() {
  const { eventId } = useParams()
  const event = eventId ? getEventById(eventId) : undefined

  useEffect(() => {
    document.title = event
      ? `${event.detailTitle ?? event.title} — EVENTRA`
      : 'Event not found — EVENTRA'

    return () => {
      document.title = 'EVENTRA — Find your somewhere.'
    }
  }, [event])

  if (!event) {
    return (
      <div className="eventra detail-not-found">
        <main className="detail-not-found-content">
          <span className="detail-eyebrow">EVENTRA ATLAS</span>
          <h1>Event not found.</h1>
          <p>This event is not in the available event catalogue.</p>
          <Link className="detail-back-link" to="/#atlas">
            <ArrowLeft size={16} /> Back to Eventra Atlas
          </Link>
        </main>
      </div>
    )
  }

  return <EventBookingPage event={event} key={event.id} />
}

interface EventBookingPageProps {
  event: EventItem
}

function EventBookingPage({ event }: EventBookingPageProps) {
  const initialQuantity = event.seats > 0 ? Math.min(2, event.seats) : 0
  const [availableSeats, setAvailableSeats] = useState(event.seats)
  const [quantity, setQuantity] = useState(initialQuantity)
  const [quantityInput, setQuantityInput] = useState(String(initialQuantity))
  const [quantityError, setQuantityError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const total = quantity * event.price
  const soldOut = availableSeats === 0
  const parsedInputQuantity = Number(quantityInput)
  const canBook =
    !soldOut &&
    !quantityError &&
    quantity > 0 &&
    quantity <= availableSeats &&
    quantityInput === String(quantity)

  function setValidQuantity(nextQuantity: number) {
    setQuantity(nextQuantity)
    setQuantityInput(String(nextQuantity))
    setQuantityError('')
  }

  function updateQuantity(eventChange: ChangeEvent<HTMLInputElement>) {
    const rawValue = eventChange.target.value
    setQuantityInput(rawValue)
    setConfirmation('')

    if (rawValue.trim() === '' || !Number.isInteger(Number(rawValue)) || Number(rawValue) < 1) {
      setQuantityError('Quantity must be a whole number of at least 1.')
      return
    }

    const nextQuantity = Number(rawValue)
    if (nextQuantity > availableSeats) {
      setQuantityError(`Only ${availableSeats} seats remaining for this event.`)
      return
    }

    setQuantity(nextQuantity)
    setQuantityError('')
  }

  function adjustQuantity(amount: number) {
    const baseQuantity = Number.isInteger(parsedInputQuantity) ? parsedInputQuantity : quantity
    const nextQuantity = Math.min(availableSeats, Math.max(1, baseQuantity + amount))
    setConfirmation('')
    setValidQuantity(nextQuantity)
  }

  function bookDemoTickets() {
    if (!canBook) return

    const bookedQuantity = quantity
    const remainingSeats = availableSeats - bookedQuantity
    setAvailableSeats(remainingSeats)
    setConfirmation(
      `Demo booking recorded for ${bookedQuantity} ticket${bookedQuantity === 1 ? '' : 's'} to ${event.title}. No real reservation was created.`,
    )

    if (remainingSeats === 0) {
      setQuantityInput('0')
    } else if (quantity > remainingSeats) {
      setValidQuantity(remainingSeats)
    }
  }

  return (
    <div className="eventra">
      <header className="top-nav detail-nav">
        <div className="nav-inner">
          <Link className="brand" to="/" aria-label="Eventra home">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
              <circle className="brand-mark" cx="12" cy="12" r="2.5" />
            </svg>
            <span>EVENTRA</span>
          </Link>

          <nav className="primary-nav" aria-label="Primary navigation">
            <Link className="active" to="/#atlas">Discover</Link>
            <Link to="/my-bookings">My Bookings</Link>
            <Link to="/profile">Profile</Link>
          </nav>

          <div className="nav-actions">
            <Link className="sign-in-link" to="/sign-in">Sign In</Link>
            <Link className="button button-light button-small" to="/#atlas">Explore Atlas</Link>
          </div>
        </div>
      </header>

      <main className="detail-main page-width">
        <div className="detail-context">
          <Link className="detail-back-link" to="/#atlas">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Eventra Atlas</span>
          </Link>
          <div className="detail-context-meta">
            <span>{event.id === 1 ? 'MUSIC · ORCHESTRAL' : event.category.toUpperCase()}</span>
            <span>{event.code}</span>
          </div>
        </div>

        <div className="detail-layout">
          <div className="detail-editorial">
            <div className="detail-hero-image">
              <img src={event.image} alt={event.imageAlt} />
              <span className="detail-image-caption">
                {String(event.id).padStart(2, '0')} · {event.category.toUpperCase()} · {event.location.toUpperCase()}
                {event.id === 1 ? ' · 51.5202° N, 0.0938° W' : ''}
              </span>
            </div>

            <section className="detail-overview">
              <h1>
                {event.id === 1 ? (
                  <>Nocturne Symphony: <em>Glass &amp; Brass</em></>
                ) : (
                  event.detailTitle ?? event.title
                )}
              </h1>

              <div className="detail-key-facts">
                <div className="detail-fact">
                  <CalendarDays size={19} aria-hidden="true" />
                  <div>
                    <span>DATE &amp; TIME</span>
                    <strong>{event.detailDateLabel}</strong>
                    {event.doorsAndDuration && <small>{event.doorsAndDuration}</small>}
                  </div>
                </div>
                <div className="detail-fact">
                  <MapPin size={20} aria-hidden="true" />
                  <div>
                    <span>VENUE &amp; ADDRESS</span>
                    <strong>{event.venue}</strong>
                    <small>{event.venueAddress ?? `${event.location}, London`}</small>
                  </div>
                </div>
              </div>
            </section>

            {event.description && (
              <section className="detail-description">
                <h2>About the experience</h2>
                {event.description.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </section>
            )}

            <section className="detail-atlas-card">
              <div>
                <span>DISTRICT ATLAS · {event.location.toUpperCase()}</span>
                {event.atlasNote && <p>{event.atlasNote}</p>}
              </div>
              <Link to="/#atlas">
                View on Atlas <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </section>
          </div>

          <aside className="booking-sidebar" aria-label="Ticket booking">
            <div className="booking-card">
              <div className="booking-price-header">
                <div>
                  <span>STANDARD ADMISSION</span>
                  <strong className="ticket-unit-price">${event.price.toFixed(2)}</strong>
                  <small>/ ticket</small>
                </div>
                <span className={`availability-badge${soldOut ? ' sold-out' : ''}`} aria-live="polite">
                  <i />
                  {soldOut ? 'SOLD OUT' : `${availableSeats} SEATS LEFT`}
                </span>
              </div>

              <div className="quantity-section">
                <div className="quantity-label-row">
                  <label htmlFor="ticket-quantity">TICKET QUANTITY</label>
                  <span>MAX <b>{availableSeats}</b></span>
                </div>
                <div className={`quantity-control${quantityError ? ' has-error' : ''}`}>
                  <button
                    aria-label="Decrease ticket quantity"
                    disabled={soldOut || (Number.isInteger(parsedInputQuantity) && parsedInputQuantity <= 1)}
                    onClick={() => adjustQuantity(-1)}
                    type="button"
                  >
                    <Minus size={17} aria-hidden="true" />
                  </button>
                  <input
                    aria-invalid={Boolean(quantityError)}
                    aria-label="Ticket quantity"
                    disabled={soldOut}
                    id="ticket-quantity"
                    max={availableSeats}
                    min={1}
                    onChange={updateQuantity}
                    step={1}
                    type="number"
                    value={quantityInput}
                  />
                  <button
                    aria-label="Increase ticket quantity"
                    disabled={soldOut || (Number.isInteger(parsedInputQuantity) && parsedInputQuantity >= availableSeats)}
                    onClick={() => adjustQuantity(1)}
                    type="button"
                  >
                    <Plus size={17} aria-hidden="true" />
                  </button>
                </div>
                {quantityError && <p className="quantity-error" role="alert">{quantityError}</p>}
              </div>

              <div className="booking-summary" aria-live="polite">
                <span className="booking-summary-title">BOOKING SUMMARY</span>
                <div className="summary-row">
                  <span>{quantity} × Standard Admission (${event.price.toFixed(2)})</span>
                  <strong>${total.toFixed(2)}</strong>
                </div>
                <div className="summary-row">
                  <span>Booking Fee</span>
                  <strong>$0.00</strong>
                </div>
                <div className="summary-total">
                  <span>TOTAL</span>
                  <strong>${total.toFixed(2)}</strong>
                </div>
              </div>

              <button
                className="button button-primary book-tickets-button"
                disabled={!canBook}
                onClick={bookDemoTickets}
                type="button"
              >
                {soldOut ? 'Sold Out' : `Book Tickets · $${total.toFixed(2)}`}
                {!soldOut && <ArrowRight size={17} aria-hidden="true" />}
              </button>

              <p className="booking-demo-notice">
                FRONTEND DEMO · NO REAL BOOKING IS CREATED OR SAVED.
              </p>

              {confirmation && (
                <div className="booking-confirmation" role="status">
                  <div><CheckCircle2 size={18} aria-hidden="true" /> DEMO BOOKING CONFIRMED</div>
                  <p>{confirmation}</p>
                </div>
              )}

              <p className="cancellation-note">
                CANCELLATION ELIGIBLE BEFORE EVENT START · INSTANT CONFIRMATION
              </p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="site-footer detail-footer">
        <div className="footer-inner page-width">
          <div className="footer-brand">
            <Link className="brand" to="/"><i /><span>EVENTRA</span></Link>
            <p>Find your somewhere. Cinematic city discovery &amp; curated culture.</p>
          </div>
          <nav aria-label="Footer navigation">
            <Link to="/#atlas">Discover</Link>
            <Link to="/my-bookings">My Bookings</Link>
            <Link to="/profile">Profile</Link>
          </nav>
          <span className="copyright">© 2026 EVENTRA. ALL RIGHTS RESERVED.</span>
        </div>
      </footer>
    </div>
  )
}

export default EventDetail
