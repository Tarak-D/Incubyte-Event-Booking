import { Info, LayoutGrid, Plus } from 'lucide-react'
import { useState } from 'react'
import { events } from './data/events'
import AdminLayout from './AdminLayout'

function AdminSeatExplorer() {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? 0)
  const selectedEvent = events.find((event) => event.id === selectedEventId)

  return (
    <AdminLayout
      activePage="seats"
      title="Seat Management"
      headerAction={<span className="admin-seat-header-status">Seat inventory · unavailable</span>}
    >
      <section className="admin-seat-controls" aria-label="Event selection and seat actions">
        <label className="admin-seat-event-field">
          <span>Select Event</span>
          <select
            aria-label="Select event"
            value={selectedEventId}
            onChange={(changeEvent) => setSelectedEventId(Number(changeEvent.target.value))}
          >
            {events.map((event) => (
              <option value={event.id} key={event.id}>
                {event.detailTitle ?? event.title} — {event.venue} ({event.detailDateLabel})
              </option>
            ))}
          </select>
        </label>
        <button
          className="admin-seat-add-button"
          type="button"
          disabled
          aria-describedby="admin-seat-actions-unavailable"
          title="Live seat inventory is not connected."
        >
          <Plus size={16} aria-hidden="true" />
          Add Seat
        </button>
      </section>

      <section className="admin-seat-summary" aria-label="Capacity summary">
        {['Total Seats', 'Available Seats', 'Booked Seats'].map((label) => (
          <article className="admin-panel admin-seat-summary-card" key={label}>
            <span>{label}</span>
            <strong>Unavailable</strong>
          </article>
        ))}
      </section>

      <section className="admin-panel admin-seat-layout" aria-label="Seating grid">
        <div className="admin-seat-layout-heading">
          <div className="admin-seat-event-context">
            <span className="admin-seat-eyebrow">CATALOG SELECTION · LIVE INVENTORY UNAVAILABLE</span>
            <h2>{selectedEvent?.venue ?? 'No catalog event selected'}</h2>
            {selectedEvent && (
              <p>
                {selectedEvent.detailTitle ?? selectedEvent.title} · {selectedEvent.code} · {selectedEvent.detailDateLabel}
              </p>
            )}
          </div>
          <span className="admin-seat-data-badge">Seat data unavailable</span>
        </div>

        <div className="admin-seat-plan-banner" aria-hidden="true">
          <span>SEATING PLAN UNAVAILABLE</span>
        </div>

        <div className="admin-seat-empty-state" role="status">
          <div className="admin-seat-empty-icon" aria-hidden="true">
            <LayoutGrid size={24} />
          </div>
          <h3>Live seat inventory is unavailable</h3>
          <p>
            Seat layout, seat numbers, booking references, and availability cannot be shown until verified seat data is connected.
          </p>
          <div className="admin-seat-actions-unavailable" id="admin-seat-actions-unavailable">
            <Info size={15} aria-hidden="true" />
            <span>Seat changes are disabled until backend seat management is available.</span>
          </div>
          <div className="admin-seat-disabled-actions" aria-label="Seat actions unavailable">
            <button type="button" disabled>Edit Seat</button>
            <button type="button" disabled>Delete Seat</button>
          </div>
        </div>
      </section>
    </AdminLayout>
  )
}

export default AdminSeatExplorer
