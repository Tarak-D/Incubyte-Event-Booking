import { useState } from 'react'
import { AlertCircle, ArrowUpRight, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { events } from './data/events'
import AdminLayout from './AdminLayout'

function formatPrice(price: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function AdminDashboard() {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? 0)
  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events[0]
  const rosterEvents = events.slice(0, 3)

  return (
    <AdminLayout
      activePage="dashboard"
      title="City Operations"
      headerAction={
        <Link className="admin-header-button" to="/admin/events/new">
          <span aria-hidden="true">+</span>
          Publish Event
        </Link>
      }
    >
      <section className="admin-telemetry" aria-label="City operations telemetry">
        <div className="admin-metric">
          <span>Catalog Events</span>
          <strong>{events.length}</strong>
        </div>
        <div className="admin-metric admin-metric-unavailable">
          <span>Upcoming</span>
          <strong>Unavailable</strong>
        </div>
        <div className="admin-metric admin-metric-unavailable">
          <span>Total Bookings</span>
          <strong>Unavailable</strong>
        </div>
        <div className="admin-metric admin-metric-unavailable">
          <span>Seat Inventory</span>
          <strong>Unavailable</strong>
        </div>
      </section>

      <section className="admin-section-grid" aria-label="City operations overview">
        <div className="admin-panel">
          <div className="admin-panel-heading">
            <h2>City Event Map</h2>
            <span>Local catalog · not live operations</span>
          </div>
          <div className="admin-map">
            <svg viewBox="0 0 800 440" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Stylized London map">
              <rect width="800" height="440" fill="#10131D" />
              <g stroke="#1E2F55" strokeWidth="1" opacity="0.5">
                <line x1="0" y1="88" x2="800" y2="88" />
                <line x1="0" y1="176" x2="800" y2="176" />
                <line x1="0" y1="264" x2="800" y2="264" />
                <line x1="0" y1="352" x2="800" y2="352" />
                <line x1="133" y1="0" x2="133" y2="440" />
                <line x1="266" y1="0" x2="266" y2="440" />
                <line x1="400" y1="0" x2="400" y2="440" />
                <line x1="533" y1="0" x2="533" y2="440" />
                <line x1="666" y1="0" x2="666" y2="440" />
              </g>
              <g stroke="#2D303B" strokeWidth="1.5" fill="none">
                <path d="M30 390 L280 230 L490 190 L770 85" />
                <path d="M180 25 L265 200 L355 420" />
                <path d="M520 20 L485 215 L615 420" />
              </g>
              <path d="M-20 290 C130 270, 220 245, 340 270 C460 295, 560 230, 690 255 C740 265, 785 280, 820 275" stroke="#192B50" strokeWidth="30" fill="none" strokeLinecap="round" />
              <path d="M-20 290 C130 270, 220 245, 340 270 C460 295, 560 230, 690 255 C740 265, 785 280, 820 275" stroke="#315BDB" strokeWidth="1" fill="none" opacity="0.45" />
              <g fill="#A9AAB8" fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="1.4" opacity="0.75">
                <text x="360" y="95">BARBICAN</text>
                <text x="455" y="285">BANKSIDE</text>
                <text x="275" y="280">SOUTHBANK</text>
                <text x="175" y="128">SOHO</text>
                <text x="585" y="122">SHOREDITCH</text>
              </g>
            </svg>

            {events.map((event, index) => (
              <button
                className={`admin-map-marker ${event.markerTone}${selectedEventId === event.id ? ' selected' : ''}`}
                key={event.id}
                type="button"
                style={{ left: event.markerPosition.left, top: event.markerPosition.top }}
                aria-label={`Select event ${event.title}`}
                aria-pressed={selectedEventId === event.id}
                onClick={() => setSelectedEventId(event.id)}
              >
                {String(index + 1).padStart(2, '0')}
              </button>
            ))}

            {selectedEvent && (
              <div className="admin-map-inspector" aria-live="polite">
                <img src={selectedEvent.image} alt={selectedEvent.imageAlt} />
                <div className="admin-inspector-copy">
                  <span>{selectedEvent.code} · CATALOG PREVIEW</span>
                  <h3>{selectedEvent.detailTitle ?? selectedEvent.title}</h3>
                  <p>{selectedEvent.venue} · {selectedEvent.detailDateLabel} · {formatPrice(selectedEvent.price)}</p>
                </div>
                <div className="admin-inspector-actions">
                  <span className="admin-unavailable-value">Status unavailable</span>
                  <Link to="/admin/events">Inspect</Link>
                </div>
              </div>
            )}
          </div>
        </div>

        <section className="admin-panel" aria-labelledby="booking-timeline-heading">
          <div className="admin-panel-heading">
            <h2 id="booking-timeline-heading">Booking Timeline</h2>
            <span>Activity unavailable</span>
          </div>
          <div className="admin-unavailable-panel">
            <span className="admin-muted-kpi">Booking records · unavailable</span>
            <h2>No activity data connected</h2>
            <p>
              The frontend has no verified booking history or customer activity. No booking events or customer names are displayed.
            </p>
            <div className="admin-notice">
              <AlertCircle size={16} aria-hidden="true" />
              <span>24-hour booking velocity is unavailable.</span>
            </div>
          </div>
        </section>
      </section>

      <section className="admin-section-grid admin-section-grid-secondary" aria-label="Event catalog and venue data">
        <div className="admin-roster">
          <div className="admin-roster-heading">
            <h2>Event Catalog</h2>
            <Link to="/admin/events">Manage Inventory <ArrowUpRight size={13} aria-hidden="true" /></Link>
          </div>
          <div className="admin-roster-grid">
            {rosterEvents.map((event) => (
              <Link className="admin-roster-card" to="/admin/events" key={event.id}>
                <img src={event.image} alt={event.imageAlt} />
                <div>
                  <span>{event.code} · {event.category}</span>
                  <strong>{event.title}</strong>
                  <small>{event.dateLabel} · {event.location}</small>
                </div>
              </Link>
            ))}
          </div>
          <p className="admin-notice">
            <Info size={16} aria-hidden="true" />
            Catalog entries and dates are local sample data, not a live operational roster.
          </p>
        </div>

        <section className="admin-panel" aria-labelledby="venue-capacity-heading">
          <div className="admin-panel-heading">
            <h2 id="venue-capacity-heading">Venue Capacity Pulse</h2>
            <span>Not provided</span>
          </div>
          <div className="admin-capacity-panel">
            <p>
              Venue capacity and booked-seat totals are not part of the current event catalog. Capacity bars and occupancy figures are unavailable.
            </p>
            <span className="admin-muted-kpi">Capacity telemetry · unavailable</span>
          </div>
        </section>
      </section>
    </AdminLayout>
  )
}

export default AdminDashboard
