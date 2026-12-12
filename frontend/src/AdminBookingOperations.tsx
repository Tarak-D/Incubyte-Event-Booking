import { useEffect, useState } from 'react'
import { Info, Search, Ticket } from 'lucide-react'
import { formatCurrency } from './utils/currency'
import { formatBookingDate } from './utils/date'
import { getApiErrorMessage } from './api/client'
import { listAdminBookings, type AdminBooking, type AdminBookingStatus } from './api/adminBookings'
import AdminLayout from './AdminLayout'

const pageSize = 25

function BookingState({
  title,
  message,
  role,
  onRetry,
}: {
  title: string
  message: string
  role?: 'status' | 'alert'
  onRetry?: () => void
}) {
  return (
    <div className="admin-booking-empty-state" role={role}>
      <div className="admin-booking-empty-icon" aria-hidden="true">
        <Ticket size={23} />
      </div>
      <span className="admin-booking-eyebrow">RESERVATION LEDGER</span>
      <h2>{title}</h2>
      <p>{message}</p>
      {onRetry && (
        <button className="admin-booking-retry" type="button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  )
}

function AdminBookingOperations() {
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<AdminBookingStatus | ''>('')
  const [offset, setOffset] = useState(0)
  const [retryCount, setRetryCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    let active = true

    listAdminBookings({
      limit: pageSize,
      offset,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(status ? { status } : {}),
    })
      .then((page) => {
        if (!active) return
        setBookings(page.items)
        setTotal(page.total)
      })
      .catch((error: unknown) => {
        if (active) setApiError(getApiErrorMessage(error, 'Booking records could not be loaded.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [offset, retryCount, search, status])

  function retry() {
    setIsLoading(true)
    setApiError('')
    setRetryCount((current) => current + 1)
  }

  function changeSearch(value: string) {
    setIsLoading(true)
    setApiError('')
    setSearch(value)
    setOffset(0)
  }

  function changeStatus(value: string) {
    if (value === '' || value === 'confirmed' || value === 'cancelled') {
      setIsLoading(true)
      setApiError('')
      setStatus(value)
      setOffset(0)
    }
  }

  function changePage(nextOffset: number) {
    setIsLoading(true)
    setApiError('')
    setOffset(nextOffset)
  }

  const firstResult = total === 0 ? 0 : offset + 1
  const lastResult = Math.min(offset + bookings.length, total)
  const hasPreviousPage = offset > 0
  const hasNextPage = offset + bookings.length < total

  return (
    <AdminLayout
      activePage="bookings"
      title="Booking Operations"
      headerAction={<span className="admin-booking-header-status">Reservation ledger · live data</span>}
    >
      <section className="admin-booking-toolbar" aria-label="Reservation search and filters">
        <label className="admin-booking-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search bookings"
            placeholder="Search reference, customer or event"
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
          />
        </label>
        <label className="admin-booking-status-filter">
          <span className="sr-only">Filter by booking status</span>
          <select
            aria-label="Filter by booking status"
            value={status}
            onChange={(event) => changeStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
      </section>

      <div className="admin-booking-filter-note">
        <Info size={15} aria-hidden="true" />
        <span>Search covers booking references, customer details and events. Records are read-only; administrator cancellation is not available.</span>
      </div>

      <section className="admin-panel admin-booking-ledger" aria-label="Reservation ledger">
        <div className="admin-booking-table-wrap">
          <table className="admin-booking-table">
            <thead>
              <tr>
                <th scope="col">Booking Ref</th>
                <th scope="col">Customer</th>
                <th scope="col">Event</th>
                <th scope="col">Qty</th>
                <th scope="col">Booked Date</th>
                <th scope="col">Status &amp; Total</th>
                <th scope="col">Cancellation Date</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8}>
                    <BookingState
                      title="Loading booking records"
                      message="Retrieving current reservations from the Eventra API."
                      role="status"
                    />
                  </td>
                </tr>
              ) : apiError ? (
                <tr>
                  <td colSpan={8}>
                    <BookingState
                      title="Booking records could not be loaded"
                      message={apiError}
                      role="alert"
                      onRetry={retry}
                    />
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <BookingState
                      title="No booking records found"
                      message="The Eventra API returned no booking records for these filters."
                      role="status"
                    />
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr className="admin-booking-row" key={booking.id}>
                    <td data-label="Booking Ref">
                      <code className="admin-booking-reference">{booking.id}</code>
                    </td>
                    <td data-label="Customer">
                      <div className="admin-booking-cell-stack">
                        <strong>{booking.customer_name}</strong>
                        <span>{booking.customer_email}</span>
                      </div>
                    </td>
                    <td data-label="Event">
                      <div className="admin-booking-cell-stack">
                        <strong>{booking.event_name}</strong>
                        <span>{booking.event_code}</span>
                        <span className="admin-booking-event-id">{booking.event_id}</span>
                      </div>
                    </td>
                    <td data-label="Qty">{booking.tickets}</td>
                    <td data-label="Booked Date">{formatBookingDate(booking.booked_at)}</td>
                    <td data-label="Status & Total">
                      <div className="admin-booking-cell-stack">
                        <span className={`admin-booking-status status-${booking.status}`}>
                          {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                        </span>
                        <strong>{formatCurrency(booking.total_price)}</strong>
                      </div>
                    </td>
                    <td data-label="Cancellation Date">Not recorded</td>
                    <td data-label="Action">
                      <button
                        className="admin-booking-cancel-disabled"
                        type="button"
                        disabled
                        aria-label={`Cancellation unavailable for booking ${booking.id}`}
                      >
                        Cancellation unavailable
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="admin-booking-pagination" aria-label="Booking result pages">
          <span>
            Showing {firstResult}–{lastResult} of {total}
          </span>
          <div>
            <button type="button" disabled={!hasPreviousPage || isLoading} onClick={() => changePage(Math.max(0, offset - pageSize))}>
              Previous
            </button>
            <button type="button" disabled={!hasNextPage || isLoading} onClick={() => changePage(offset + pageSize)}>
              Next
            </button>
          </div>
        </div>
      </section>
    </AdminLayout>
  )
}

export default AdminBookingOperations
