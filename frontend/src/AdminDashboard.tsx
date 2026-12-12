import { useEffect, useState } from 'react'
import { AlertCircle, ArrowUpRight, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from './api/client'
import { listEvents, type ApiEvent } from './api/events'
import { formatCurrency } from './utils/currency'
import AdminLayout from './AdminLayout'

function formatEventDate(value: string) {
  return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

function AdminDashboard() {
  const [events, setEvents] = useState<ApiEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    let active = true
    listEvents()
      .then((result) => {
        if (active) setEvents(result)
      })
      .catch((error: unknown) => {
        if (active) setApiError(getApiErrorMessage(error, 'Events could not be loaded.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  const eventCount = isLoading ? 'Loading…' : apiError ? 'Unavailable' : events.length
  const categoryCount = isLoading
    ? 'Loading…'
    : apiError
      ? 'Unavailable'
      : new Set(events.map((event) => event.category)).size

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
          <span>Live Events</span>
          <strong>{eventCount}</strong>
        </div>
        <div className="admin-metric">
          <span>Event Categories</span>
          <strong>{categoryCount}</strong>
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
            <h2>Event Locations</h2>
            <span>Coordinates unavailable</span>
          </div>
          <div className="admin-map">
            <div className="admin-unavailable-panel">
              <span className="admin-muted-kpi">Geographic data · unavailable</span>
              <h2>Events are not mapped</h2>
              <p>
                Event records include venue names but do not provide geographic coordinates. No map markers are shown.
              </p>
            </div>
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
              No admin booking summary endpoint is available. Booking events, customer names, and booking counts are not shown.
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
            <h2>Live Event Catalog</h2>
            <Link to="/admin/events">Manage Inventory <ArrowUpRight size={13} aria-hidden="true" /></Link>
          </div>

          {isLoading && <div className="admin-notice" role="status">Loading events from Eventra…</div>}
          {apiError && (
            <div className="admin-notice admin-notice-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{apiError}</span>
            </div>
          )}
          {!isLoading && !apiError && events.length === 0 && (
            <div className="admin-unavailable-panel" role="status">
              <span className="admin-muted-kpi">Event feed · empty</span>
              <h2>No upcoming events yet.</h2>
              <p>The Eventra API returned no upcoming events.</p>
            </div>
          )}
          {!isLoading && !apiError && events.length > 0 && (
            <div className="admin-roster-grid">
              {events.map((event) => (
                <Link className="admin-roster-card" to="/admin/events" key={event.id}>
                  <div>
                    <span>{event.event_code} · {event.category}</span>
                    <strong>{event.name}</strong>
                    <small>{formatEventDate(event.event_datetime)} · {event.venue}</small>
                    <small>
                      {formatCurrency(event.ticket_price)} · {event.available_seats} seats available
                    </small>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <p className="admin-notice">
            <Info size={16} aria-hidden="true" />
            Event code, name, category, venue, date, ticket price, and availability are from the API. Editorial images and coordinates are not provided.
          </p>
        </div>

        <section className="admin-panel" aria-labelledby="venue-capacity-heading">
          <div className="admin-panel-heading">
            <h2 id="venue-capacity-heading">Venue Capacity Pulse</h2>
            <span>Not provided</span>
          </div>
          <div className="admin-capacity-panel">
            <p>
              The API provides available seats per event, but no booking totals or venue capacity aggregate. Occupancy figures are unavailable.
            </p>
            <span className="admin-muted-kpi">Capacity telemetry · unavailable</span>
          </div>
        </section>
      </section>
    </AdminLayout>
  )
}

export default AdminDashboard
