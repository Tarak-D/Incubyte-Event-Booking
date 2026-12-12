import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, CalendarClock, CircleX, Info, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cancelBooking, listMyBookings, type Booking } from './api/bookings'
import { getApiErrorMessage } from './api/client'
import { formatCurrency } from './utils/currency'
import CustomerAreaLayout from './CustomerAreaLayout'

type BookingTab = 'upcoming' | 'past'

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

function MyBookings() {
  const [activeTab, setActiveTab] = useState<BookingTab>('upcoming')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [refreshError, setRefreshError] = useState('')
  const [cancellationError, setCancellationError] = useState('')
  const [notice, setNotice] = useState('')
  const [now] = useState(() => Date.now())

  const refreshBookings = useCallback(async (afterCancellation = false) => {
    setIsLoading(true)
    setError('')
    setRefreshError('')
    try {
      setBookings(await listMyBookings())
    } catch (requestError) {
      const message = getApiErrorMessage(requestError, 'Your bookings could not be loaded.')
      if (afterCancellation) {
        setRefreshError(message)
      } else {
        setError(message)
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listMyBookings()
      .then((result) => {
        if (active) setBookings(result)
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Your bookings could not be loaded.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => { active = false }
  }, [])

  const partitionedBookings = useMemo(() => {
    return {
      upcoming: bookings.filter((booking) => (
        booking.status === 'confirmed' && new Date(booking.event.event_datetime).getTime() > now
      )),
      past: bookings.filter((booking) => (
        booking.status === 'cancelled' || new Date(booking.event.event_datetime).getTime() <= now
      )),
    }
  }, [bookings, now])

  async function handleCancel(booking: Booking) {
    const confirmed = window.confirm(`Cancel your booking for "${booking.event.name}"?`)
    if (!confirmed) return

    setPendingId(booking.id)
    setError('')
    setRefreshError('')
    setCancellationError('')
    setNotice('')
    try {
      const result = await cancelBooking(booking.id)
      if (result.status !== 'cancelled') {
        setCancellationError('Eventra did not confirm that the booking was cancelled.')
        return
      }

      setBookings((current) => current.map((item) => (
        item.id === booking.id ? { ...item, status: result.status } : item
      )))
      setNotice(`Booking cancelled. ${result.tickets_restored} ticket${result.tickets_restored === 1 ? '' : 's'} returned to availability.`)
      await refreshBookings(true)
    } catch (requestError) {
      setCancellationError(getApiErrorMessage(requestError, 'The booking could not be cancelled.'))
    } finally {
      setPendingId(null)
    }
  }

  const visibleBookings = partitionedBookings[activeTab]

  return (
    <CustomerAreaLayout activePage="bookings">
      <section className="customer-page-heading" aria-labelledby="bookings-heading">
        <div className="customer-heading-copy">
          <span className="customer-eyebrow">CUSTOMER RESERVATIONS</span>
          <h1>My <em>Bookings</em></h1>
          <p>Review your confirmed tickets and cancellation status.</p>
        </div>
        <div className="customer-stats" aria-label="Booking totals">
          <div className="customer-stat">
            <span>Upcoming Passes</span>
            <strong>{isLoading ? '…' : partitionedBookings.upcoming.length}</strong>
          </div>
          <div className="customer-stat">
            <span>Past &amp; Cancelled</span>
            <strong>{isLoading ? '…' : partitionedBookings.past.length}</strong>
          </div>
        </div>
      </section>

      <div className="booking-tabs" role="tablist" aria-label="Booking history tabs">
        <button
          className="booking-tab"
          id="booking-tab-upcoming"
          type="button"
          role="tab"
          aria-selected={activeTab === 'upcoming'}
          aria-controls="booking-panel-upcoming"
          onClick={() => setActiveTab('upcoming')}
        >
          <span className="booking-tab-number">01</span>
          <span>Upcoming Bookings</span>
          <span className="booking-tab-arrow" aria-hidden="true">↘</span>
        </button>
        <button
          className="booking-tab"
          id="booking-tab-past"
          type="button"
          role="tab"
          aria-selected={activeTab === 'past'}
          aria-controls="booking-panel-past"
          onClick={() => setActiveTab('past')}
        >
          <span className="booking-tab-number">02</span>
          <span>Past &amp; Cancelled</span>
          <span className="booking-tab-arrow" aria-hidden="true">↗</span>
        </button>
      </div>

      <section
        className="booking-panel"
        id={`booking-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`booking-tab-${activeTab}`}
      >
        {isLoading && <div className="customer-empty-state" role="status">Loading your bookings…</div>}
        {!isLoading && error && (
          <div className="customer-empty-state" role="alert">
            <h2>Booking history could not be loaded</h2>
            <p>{error}</p>
            <button className="customer-primary-link" type="button" onClick={() => void refreshBookings()}>
              Try again
            </button>
          </div>
        )}
        {cancellationError && (
          <p className="profile-alert profile-alert-error" role="alert">
            <Info size={16} aria-hidden="true" />
            <span>Cancellation failed. {cancellationError}</span>
          </p>
        )}
        {notice && (
          <p className="profile-alert" role="status"><Info size={16} aria-hidden="true" />{notice}</p>
        )}
        {!isLoading && refreshError && (
          <div className="customer-empty-state" role="alert">
            <h2>Booking history could not be refreshed.</h2>
            <p>{refreshError}</p>
            <button className="customer-primary-link" type="button" onClick={() => void refreshBookings(true)}>
              Retry booking history
            </button>
          </div>
        )}

        {!isLoading && !error && !refreshError && !notice && visibleBookings.length === 0 && (
          <div className="customer-empty-state">
            <span className="customer-empty-icon"><Ticket size={30} aria-hidden="true" /></span>
            <h2>{bookings.length === 0 ? 'No bookings yet' : 'No bookings in this section'}</h2>
            <p>Your confirmed reservations and cancellation status will appear here.</p>
            <Link className="customer-primary-link" to="/#atlas">
              Discover Events <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        )}

        {!isLoading && !error && !refreshError && visibleBookings.length > 0 && (
          <div className="customer-booking-list">
            {visibleBookings.map((booking) => {
              const isCancellable = booking.status === 'confirmed' &&
                new Date(booking.event.event_datetime).getTime() > now
              return (
                <article className="customer-booking-card" key={booking.id}>
                  <div className="customer-booking-copy">
                    <span className="customer-eyebrow">{booking.event.event_code}</span>
                    <h2>{booking.event.name}</h2>
                    <p><CalendarClock size={15} aria-hidden="true" />{formatDate(booking.event.event_datetime)}</p>
                    <p>{booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} · Booked {formatDate(booking.booked_at)}</p>
                    {booking.seats.length > 0 && (
                      <p>Seats: {booking.seats.map((seat) => `${seat.row_label}${seat.seat_number}`).join(', ')}</p>
                    )}
                    <p>Total paid at booking: {formatCurrency(booking.total_price)}</p>
                    <strong className={`customer-booking-status status-${booking.status}`}>{booking.status}</strong>
                  </div>
                  {isCancellable && (
                    <button
                      aria-label={`Cancel booking for ${booking.event.name}`}
                      className="customer-cancel-button"
                      type="button"
                      disabled={pendingId === booking.id}
                      onClick={() => void handleCancel(booking)}
                    >
                      <CircleX size={15} aria-hidden="true" />
                      {pendingId === booking.id ? 'Cancelling…' : 'Cancel Booking'}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        )}

        <p className="profile-alert">
          <Info size={16} aria-hidden="true" />
          Cancellation is available before the event starts and is confirmed by the Eventra API.
        </p>
      </section>
    </CustomerAreaLayout>
  )
}

export default MyBookings
