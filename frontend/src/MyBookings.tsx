import { useState } from 'react'
import { ArrowUpRight, CalendarClock, Info, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerAreaLayout from './CustomerAreaLayout'

type BookingTab = 'upcoming' | 'past'

function BookingUnavailable() {
  return (
    <div className="customer-empty-state">
      <span className="customer-empty-icon"><Ticket size={30} aria-hidden="true" /></span>
      <h2>Booking history is unavailable</h2>
      <p>
        Reservation data is not connected in this preview. No booking records or cancellation status are being shown.
      </p>
      <Link className="customer-primary-link" to="/#atlas">
        Discover Events <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </div>
  )
}

function MyBookings() {
  const [activeTab, setActiveTab] = useState<BookingTab>('upcoming')

  return (
    <CustomerAreaLayout activePage="bookings">
      <section className="customer-page-heading" aria-labelledby="bookings-heading">
        <div className="customer-heading-copy">
          <span className="customer-eyebrow">CUSTOMER RESERVATIONS</span>
          <h1 id="bookings-heading">My <em>Bookings</em></h1>
          <p>Review reservation status, event coordinates, and cancellation eligibility once booking history is connected.</p>
        </div>
        <div className="customer-stats" aria-label="Booking totals">
          <div className="customer-stat">
            <span>Upcoming Passes</span>
            <strong aria-label="Unavailable">—</strong>
          </div>
          <div className="customer-stat">
            <span>Past Events</span>
            <strong aria-label="Unavailable">—</strong>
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
        id="booking-panel-upcoming"
        role="tabpanel"
        aria-labelledby="booking-tab-upcoming"
        hidden={activeTab !== 'upcoming'}
      >
        <BookingUnavailable />
        <p className="profile-alert">
          <Info size={16} aria-hidden="true" />
          Cancellation controls are unavailable until verified bookings and the cancellation service are connected.
        </p>
      </section>

      <section
        className="booking-panel"
        id="booking-panel-past"
        role="tabpanel"
        aria-labelledby="booking-tab-past"
        hidden={activeTab !== 'past'}
      >
        <BookingUnavailable />
        <p className="profile-alert">
          <CalendarClock size={16} aria-hidden="true" />
          Past and cancelled booking statuses will appear when booking history is connected.
        </p>
      </section>
    </CustomerAreaLayout>
  )
}

export default MyBookings
