import { Info, Search, Ticket } from 'lucide-react'
import AdminLayout from './AdminLayout'

function BookingUnavailableState() {
  return (
    <div className="admin-booking-empty-state">
      <div className="admin-booking-empty-icon" aria-hidden="true">
        <Ticket size={23} />
      </div>
      <span className="admin-booking-eyebrow">RESERVATION LEDGER</span>
      <h2>Booking records unavailable</h2>
      <p>
        Booking data is not connected to this preview. Customer details, reservation history,
        payment records, and cancellation eligibility cannot be displayed.
      </p>
      <div className="admin-booking-guidance">
        <Info size={16} aria-hidden="true" />
        <span>Search and filters are disabled until verified booking records are available.</span>
      </div>
      <button className="admin-booking-cancel-disabled" type="button" disabled>
        Cancellation unavailable
      </button>
    </div>
  )
}

function AdminBookingOperations() {
  return (
    <AdminLayout
      activePage="bookings"
      title="Booking Operations"
      headerAction={<span className="admin-booking-header-status">Reservation ledger · unavailable</span>}
    >
      <section className="admin-booking-toolbar" aria-label="Reservation search and filters">
        <label className="admin-booking-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search bookings"
            placeholder="Search unavailable until booking data is connected"
            disabled
          />
        </label>
        <select aria-label="Filter by event" disabled defaultValue="">
          <option value="">Event filter unavailable</option>
        </select>
        <select aria-label="Filter by booking status" disabled defaultValue="">
          <option value="">Status filter unavailable</option>
        </select>
      </section>

      <div className="admin-booking-filter-note">
        Booking data services are not connected. These controls cannot search or filter reservations.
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
                <th scope="col">Status &amp; Payment</th>
                <th scope="col">Cancellation Info</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={8}><BookingUnavailableState /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  )
}

export default AdminBookingOperations
