import { useEffect, useState, type FormEvent } from 'react'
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
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { createBooking } from './api/bookings'
import { getApiErrorMessage } from './api/client'
import {
  getEvent,
  getEventSeatLayout,
  type ApiEvent,
  type EventSeat,
  type EventSeatLayout,
} from './api/events'
import { useAuth } from './auth/useAuth'
import CustomerAccountLink from './CustomerAccountLink'
import { formatCurrency } from './utils/currency'
import './App.css'
import './EventDetail.css'

const imageForCategory: Record<string, string> = {
  arts: '/assets/images/event_art_pavilion.jpg',
  music: '/assets/images/featured_symphony.jpg',
  sports: '/assets/images/event_night_marathon.jpg',
  technology: '/assets/images/event_tech_summit.jpg',
  conference: '/assets/images/event_tech_summit.jpg',
  theatre: '/assets/images/event_theatre_stage.jpg',
}

type EventRequestState =
  | { eventId: string; status: 'loaded'; event: ApiEvent }
  | { eventId: string; status: 'error'; message: string }

type SeatLayoutState =
  | { status: 'loading' }
  | { status: 'loaded'; layout: EventSeatLayout }
  | { status: 'error'; message: string }

function groupSeatsByRow(seats: EventSeat[]): [string, EventSeat[]][] {
  const rows = new Map<string, EventSeat[]>()
  for (const seat of seats) {
    rows.set(seat.row_label, [...(rows.get(seat.row_label) ?? []), seat])
  }
  return [...rows.entries()].sort(([left], [right]) => left.localeCompare(right))
}

function seatLabel(seat: Pick<EventSeat, 'row_label' | 'seat_number'>): string {
  return `${seat.row_label}${seat.seat_number}`
}

function EventDetail() {
  const { eventId } = useParams()
  const [requestState, setRequestState] = useState<EventRequestState | null>(null)

  useEffect(() => {
    if (!eventId) return

    let active = true
    getEvent(eventId)
      .then((result) => {
        if (active) setRequestState({ eventId, status: 'loaded', event: result })
      })
      .catch((error: unknown) => {
        if (active) {
          setRequestState({
            eventId,
            status: 'error',
            message: getApiErrorMessage(error, 'Event details could not be loaded.'),
          })
        }
      })

    return () => { active = false }
  }, [eventId])

  const currentRequest = requestState?.eventId === eventId ? requestState : null
  const event = currentRequest?.status === 'loaded' ? currentRequest.event : null
  const loadError = currentRequest?.status === 'error' ? currentRequest.message : ''
  const isLoading = Boolean(eventId) && !currentRequest

  useEffect(() => {
    document.title = event ? `${event.name} — EVENTRA` : 'Event details — EVENTRA'
    return () => { document.title = 'EVENTRA — Find your somewhere.' }
  }, [event])

  if (isLoading) {
    return <main className="detail-not-found"><p role="status">Loading event details…</p></main>
  }

  if (!event) {
    return (
      <div className="eventra detail-not-found">
        <main className="detail-not-found-content">
          <span className="detail-eyebrow">EVENTRA ATLAS</span>
          <h1>{loadError === 'This event is no longer available.' || !eventId ? 'Event not found.' : 'Event unavailable.'}</h1>
          <p role="alert">{loadError || 'This event is not available in the event catalogue.'}</p>
          <Link className="detail-back-link" to="/#atlas">
            <ArrowLeft size={16} /> Back to Eventra Atlas
          </Link>
        </main>
      </div>
    )
  }

  return <EventBookingPage event={event} key={event.id} />
}

function EventBookingPage({ event: initialEvent }: { event: ApiEvent }) {
  const [event, setEvent] = useState(initialEvent)
  const [seatLayoutState, setSeatLayoutState] = useState<SeatLayoutState | null>(null)
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([])
  const [seatLayoutRetry, setSeatLayoutRetry] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [quantityInput, setQuantityInput] = useState('1')
  const [quantityError, setQuantityError] = useState('')
  const [requestError, setRequestError] = useState('')
  const [isBooking, setIsBooking] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const date = new Date(event.event_datetime)
  const assignedSeatMode = event.booking_mode === 'assigned_seats'
  const seatLayout = seatLayoutState?.status === 'loaded' ? seatLayoutState.layout : null
  const isLoadingSeatLayout = assignedSeatMode && (
    seatLayoutState === null || seatLayoutState.status === 'loading'
  )
  const availableSeats = assignedSeatMode && seatLayout
    ? seatLayout.seats.filter((seat) => seat.status === 'available').length
    : event.available_seats
  const price = Number(event.ticket_price)
  const selectedSeats = seatLayout?.seats.filter((seat) => selectedSeatIds.includes(seat.id)) ?? []
  const selectedLabels = selectedSeats.map(seatLabel)
  const bookingQuantity = assignedSeatMode ? selectedSeatIds.length : quantity
  const total = bookingQuantity * price
  const soldOut = availableSeats === 0
  const customerAccess = session?.role === 'CUSTOMER'
  const image = imageForCategory[event.category.toLowerCase()] ?? '/assets/images/hero_aerial_city.jpg'
  const canBook = customerAccess && !soldOut && (
    assignedSeatMode
      ? Boolean(seatLayout && selectedSeatIds.length > 0 && selectedSeats.length === selectedSeatIds.length)
      : !quantityError && quantity > 0 && quantity <= availableSeats
  )

  useEffect(() => {
    if (!assignedSeatMode) return

    let active = true
    getEventSeatLayout(event.id)
      .then((layout) => {
        if (active) setSeatLayoutState({ status: 'loaded', layout })
      })
      .catch((error: unknown) => {
        if (active) {
          setSeatLayoutState({
            status: 'error',
            message: getApiErrorMessage(error, 'Seat availability could not be loaded.'),
          })
        }
      })

    return () => { active = false }
  }, [assignedSeatMode, event.id, seatLayoutRetry])

  function updateQuantity(value: string) {
    setQuantityInput(value)
    setConfirmation('')
    setRequestError('')
    const parsed = Number(value)
    if (!Number.isInteger(parsed) || parsed < 1) {
      setQuantityError('Quantity must be a whole number of at least 1.')
      return
    }
    if (parsed > availableSeats) {
      setQuantityError(`Only ${availableSeats} seats are available for this event.`)
      return
    }
    setQuantity(parsed)
    setQuantityError('')
  }

  function adjustQuantity(amount: number) {
    const base = Number.isInteger(Number(quantityInput)) ? Number(quantityInput) : quantity
    const next = Math.min(availableSeats, Math.max(1, base + amount))
    updateQuantity(String(next))
  }

  async function submitBooking(eventSubmit: FormEvent<HTMLFormElement>) {
    eventSubmit.preventDefault()
    setRequestError('')
    if (!session) {
      navigate('/sign-in', { state: { from: { pathname: location.pathname } } })
      return
    }
    if (!customerAccess || !canBook) return

    setIsBooking(true)
    try {
      const bookedLabels = selectedLabels
      const booking = await createBooking(
        event.id,
        assignedSeatMode ? selectedSeatIds : quantity,
      )
      setConfirmation(assignedSeatMode
        ? `Booking confirmed for ${bookedLabels.join(', ')}. Total: ${formatCurrency(booking.total_price)}.`
        : `Booking confirmed for ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'}. Total: ${formatCurrency(booking.total_price)}.`,
      )
      setSelectedSeatIds([])
      try {
        const [refreshedEvent, refreshedLayout] = await Promise.all([
          getEvent(event.id),
          assignedSeatMode ? getEventSeatLayout(event.id) : Promise.resolve(null),
        ])
        setEvent(refreshedEvent)
        setQuantity((current) => Math.min(current, refreshedEvent.available_seats))
        setQuantityInput(String(Math.min(quantity, refreshedEvent.available_seats)))
        if (refreshedLayout) setSeatLayoutState({ status: 'loaded', layout: refreshedLayout })
      } catch (error: unknown) {
        setRequestError(
          `Booking confirmed, but availability could not be refreshed. ${getApiErrorMessage(error, 'Reload the page to see current seats.')}`,
        )
      }
    } catch (error) {
      setRequestError(getApiErrorMessage(error, 'Booking could not be completed. Please try again.'))
      if (assignedSeatMode) {
        setSelectedSeatIds([])
        try {
          setSeatLayoutState({
            status: 'loaded',
            layout: await getEventSeatLayout(event.id),
          })
        } catch (refreshError: unknown) {
          setSeatLayoutState({
            status: 'error',
            message: getApiErrorMessage(refreshError, 'Seat availability could not be refreshed.'),
          })
        }
      }
    } finally {
      setIsBooking(false)
    }
  }

  function toggleSeat(seat: EventSeat) {
    if (seat.status !== 'available' || isBooking) return
    setSelectedSeatIds((current) => (
      current.includes(seat.id)
        ? current.filter((seatId) => seatId !== seat.id)
        : [...current, seat.id]
    ))
    setConfirmation('')
    setRequestError('')
  }

  function retrySeatLayout() {
    setSeatLayoutState({ status: 'loading' })
    setSelectedSeatIds([])
    setSeatLayoutRetry((current) => current + 1)
  }
  function onQuantityStep(amount: number) {
    if (availableSeats === 0) return
    adjustQuantity(amount)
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
            <CustomerAccountLink className="sign-in-link" />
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
            <span>{event.category.toUpperCase()}</span>
            <span>{event.event_code}</span>
          </div>
        </div>

        <div className="detail-layout">
          <div className="detail-editorial">
            <div className="detail-hero-image">
              <img src={image} alt={`${event.name} at ${event.venue}`} />
              <span className="detail-image-caption">{event.event_code} · {event.category.toUpperCase()}</span>
            </div>
            <section className="detail-overview">
              <h1>{event.name}</h1>
              <div className="detail-key-facts">
                <div className="detail-fact">
                  <CalendarDays size={19} aria-hidden="true" />
                  <div>
                    <span>DATE &amp; TIME</span>
                    <strong>{date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
                  </div>
                </div>
                <div className="detail-fact">
                  <MapPin size={20} aria-hidden="true" />
                  <div>
                    <span>VENUE</span>
                    <strong>{event.venue}</strong>
                  </div>
                </div>
              </div>
            </section>
            <section className="detail-description">
              <h2>About the experience</h2>
              <p>Event details are provided by the event organizer. Check the date, venue, ticket price, and availability before booking.</p>
            </section>
            <section className="detail-atlas-card">
              <div>
                <span>EVENTRA ATLAS · {event.category.toUpperCase()}</span>
                <p>Explore current events and live ticket availability.</p>
              </div>
              <Link to="/#atlas">View Atlas <ArrowUpRight size={15} aria-hidden="true" /></Link>
            </section>
          </div>

          <aside className="booking-sidebar" aria-label="Ticket booking">
            <form className="booking-card" onSubmit={submitBooking}>
              <div className="booking-price-header">
                <div>
                  <span>{assignedSeatMode ? 'NUMBERED SEATS' : 'STANDARD ADMISSION'}</span>
                  <strong className="ticket-unit-price">{formatCurrency(event.ticket_price)}</strong>
                  <small>{assignedSeatMode ? '/ seat' : '/ ticket'}</small>
                </div>
                <span className={`availability-badge${soldOut ? ' sold-out' : ''}`} aria-live="polite">
                  <i />
                  {soldOut ? 'SOLD OUT' : `${availableSeats} SEATS AVAILABLE`}
                </span>
              </div>
              {assignedSeatMode ? (
                <section className="seat-selection-panel" aria-label="Choose numbered seats">
                  <div className="seat-selection-heading">
                    <span>SELECT YOUR SEATS</span>
                    <small>{selectedSeatIds.length} selected</small>
                  </div>
                  {isLoadingSeatLayout && (
                    <p className="seat-layout-message" role="status">Loading live seat availability…</p>
                  )}
                  {seatLayoutState?.status === 'error' && (
                    <div className="seat-layout-message" role="alert">
                      <p>{seatLayoutState.message}</p>
                      <button type="button" onClick={retrySeatLayout}>Retry seat availability</button>
                    </div>
                  )}
                  {seatLayout && seatLayout.seats.length === 0 && (
                    <p className="seat-layout-message" role="status">No individual seats are configured for this event.</p>
                  )}
                  {seatLayout && seatLayout.seats.length > 0 && (
                    <>
                      <div className="seat-map" aria-label="Seats grouped by row">
                        {groupSeatsByRow(seatLayout.seats).map(([row, seats]) => (
                          <div className="seat-row" key={row}>
                            <span className="seat-row-label" aria-label={`Row ${row}`}>{row}</span>
                            <div className="seat-row-items">
                              {seats.map((seat) => {
                                const selected = selectedSeatIds.includes(seat.id)
                                return (
                                  <button
                                    aria-label={`Seat ${seatLabel(seat)}, ${selected ? 'selected' : seat.status}`}
                                    aria-pressed={selected}
                                    className={`seat-choice seat-choice-${seat.status}${selected ? ' is-selected' : ''}`}
                                    disabled={seat.status !== 'available' || isBooking}
                                    key={seat.id}
                                    onClick={() => toggleSeat(seat)}
                                    type="button"
                                  >
                                    {seat.seat_number}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="seat-legend" aria-label="Seat status legend">
                        <span><i className="seat-legend-available" />Available</span>
                        <span><i className="seat-legend-selected" />Selected</span>
                        <span><i className="seat-legend-booked" />Booked</span>
                        <span><i className="seat-legend-retired" />Retired</span>
                      </div>
                    </>
                  )}
                </section>
              ) : (
                <div className="quantity-section">
                  <div className="quantity-label-row">
                    <label htmlFor="ticket-quantity">TICKET QUANTITY</label>
                    <span>MAX <b>{availableSeats}</b></span>
                  </div>
                  <div className={`quantity-control${quantityError ? ' has-error' : ''}`}>
                    <button
                      aria-label="Decrease ticket quantity"
                      disabled={soldOut || quantity <= 1}
                      onClick={() => onQuantityStep(-1)}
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
                      onChange={(change) => updateQuantity(change.target.value)}
                      step={1}
                      type="number"
                      value={quantityInput}
                    />
                    <button
                      aria-label="Increase ticket quantity"
                      disabled={soldOut || quantity >= availableSeats}
                      onClick={() => onQuantityStep(1)}
                      type="button"
                    >
                      <Plus size={17} aria-hidden="true" />
                    </button>
                  </div>
                  {quantityError && <p className="quantity-error" role="alert">{quantityError}</p>}
                </div>
              )}
              <div className="booking-summary" aria-live="polite">
                <span className="booking-summary-title">BOOKING SUMMARY</span>
                <div className="summary-row">
                  <span>
                    {assignedSeatMode
                      ? selectedLabels.length > 0
                        ? `${selectedLabels.join(', ')} (${selectedLabels.length} × ${formatCurrency(event.ticket_price)})`
                        : 'Select seats to see your total'
                      : `${quantity} × Standard Admission (${formatCurrency(event.ticket_price)})`}
                  </span>
                  <strong>{formatCurrency(total)}</strong>
                </div>
                <div className="summary-total">
                  <span>TOTAL</span>
                  <strong>{formatCurrency(total)}</strong>
                </div>
              </div>
              <button
                className="button button-primary book-tickets-button"
                disabled={
                  isBooking ||
                  soldOut ||
                  Boolean(quantityError) ||
                  (Boolean(session) && !customerAccess) ||
                  (assignedSeatMode && customerAccess && !canBook)
                }
                type="submit"
              >
                {isBooking
                  ? 'Booking…'
                  : soldOut
                    ? 'Sold Out'
                    : session && !customerAccess
                      ? 'Customer Account Required'
                      : !customerAccess
                        ? `Sign In to Book · ${formatCurrency(total)}`
                        : assignedSeatMode
                          ? `Reserve Seats · ${formatCurrency(total)}`
                          : `Book Tickets · ${formatCurrency(total)}`}
                {!soldOut && !isBooking && <ArrowRight size={17} aria-hidden="true" />}
              </button>
              {!session && <p className="booking-demo-notice">SIGN IN WITH A CUSTOMER ACCOUNT TO RESERVE TICKETS.</p>}
              {session?.role === 'ADMIN' && <p className="booking-demo-notice">Ticket booking is available to customer accounts.</p>}
              {requestError && <p className="quantity-error" role="alert">{requestError}</p>}
              {confirmation && (
                <div className="booking-confirmation" role="status">
                  <div><CheckCircle2 size={18} aria-hidden="true" /> BOOKING CONFIRMED</div>
                  <p>{confirmation}</p>
                  <Link to="/my-bookings">View My Bookings</Link>
                </div>
              )}
              <p className="cancellation-note">CANCELLATION AVAILABLE BEFORE EVENT START</p>
            </form>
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
