import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, Info, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { events, type EventItem } from './data/events'
import AdminLayout from './AdminLayout'

const categories = Array.from(new Set(events.map((event) => event.category)))
const dialogFocusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function formatPrice(price: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

function AdminEventManagement() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('ALL')
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? 0)
  const [notice, setNotice] = useState('')
  const [pendingDelete, setPendingDelete] = useState<EventItem | null>(null)
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftVenue, setDraftVenue] = useState('')
  const [draftPrice, setDraftPrice] = useState('')
  const deleteDialogRef = useRef<HTMLElement | null>(null)
  const editDialogRef = useRef<HTMLFormElement | null>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const filteredEvents = events.filter((event) => {
    const searchText = `${event.code} ${event.title} ${event.detailTitle ?? ''} ${event.venue}`.toLowerCase()
    return searchText.includes(query.trim().toLowerCase()) && (category === 'ALL' || event.category === category)
  })
  const selectedEvent = filteredEvents.find((event) => event.id === selectedEventId) ?? filteredEvents[0]

  function openEditPreview(event: EventItem, trigger: HTMLElement) {
    returnFocusRef.current = trigger
    setNotice('')
    setEditingEvent(event)
    setDraftTitle(event.detailTitle ?? event.title)
    setDraftVenue(event.venue)
    setDraftPrice(String(event.price))
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLElement>, closeDialog: () => void) {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeDialog()
      return
    }

    if (event.key !== 'Tab') return

    const dialog = event.currentTarget
    const focusableElements = Array.from(dialog.querySelectorAll<HTMLElement>(dialogFocusableSelector))
    const firstFocusable = focusableElements[0]
    const lastFocusable = focusableElements[focusableElements.length - 1]

    if (!firstFocusable || !lastFocusable) {
      event.preventDefault()
      return
    }

    const focusIsOutsideDialog = !dialog.contains(document.activeElement)
    if (event.shiftKey && (document.activeElement === firstFocusable || focusIsOutsideDialog)) {
      event.preventDefault()
      lastFocusable.focus()
    } else if (!event.shiftKey && (document.activeElement === lastFocusable || focusIsOutsideDialog)) {
      event.preventDefault()
      firstFocusable.focus()
    }
  }

  useLayoutEffect(() => {
    const dialog = editingEvent ? editDialogRef.current : deleteDialogRef.current
    if (!dialog) return

    const app = dialog.closest<HTMLElement>('.admin-app')
    const inertedElements: Array<{ element: HTMLElement; wasInert: boolean }> = []
    let branch: HTMLElement = dialog

    while (app && branch !== app) {
      const parent = branch.parentElement
      if (!parent) break

      for (const sibling of Array.from(parent.children)) {
        if (sibling instanceof HTMLElement && sibling !== branch) {
          inertedElements.push({ element: sibling, wasInert: sibling.hasAttribute('inert') })
          sibling.setAttribute('inert', '')
        }
      }

      branch = parent
    }

    dialog.querySelector<HTMLElement>(dialogFocusableSelector)?.focus()

    return () => {
      inertedElements.forEach(({ element, wasInert }) => {
        if (wasInert) {
          element.setAttribute('inert', '')
        } else {
          element.removeAttribute('inert')
        }
      })
      returnFocusRef.current?.focus()
      returnFocusRef.current = null
    }
  }, [editingEvent, pendingDelete])

  function submitEditPreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(`Edit preview for ${editingEvent?.code} only. No event data was changed or saved.`)
    setEditingEvent(null)
  }

  function confirmDeletePreview() {
    if (!pendingDelete) return
    setNotice(`Deletion preview only: ${pendingDelete.code} remains in the catalog. No event was deleted.`)
    setPendingDelete(null)
  }

  return (
    <AdminLayout
      activePage="events"
      title="Event Inventory Studio"
      headerAction={
        <Link className="admin-header-button" to="/admin/events/new">
          <span aria-hidden="true">+</span>
          Publish Event
        </Link>
      }
    >
      {notice && (
        <div className="admin-notice" role="status">
          <Info size={16} aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <section className="admin-event-toolbar" aria-label="Event catalog filters">
        <div className="admin-event-filters">
          <label className="admin-search-wrap">
            <Search size={17} aria-hidden="true" />
            <input
              className="admin-search"
              type="search"
              aria-label="Search events"
              placeholder="Search by code, title, or venue..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setNotice('')
              }}
            />
          </label>
          <select
            className="admin-select"
            aria-label="Filter by category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
              setNotice('')
            }}
          >
            <option value="ALL">All Categories</option>
            {categories.map((item) => <option value={item} key={item}>{item}</option>)}
          </select>
          <select className="admin-select" aria-label="Filter by operational status" disabled defaultValue="unavailable">
            <option value="unavailable">Status unavailable</option>
          </select>
        </div>
        <span className="admin-preview-badge">Local catalog · not live</span>
      </section>

      <section className="admin-section-grid admin-event-workspace" aria-label="Event inventory">
        <div className="admin-panel">
          <div className="admin-table-wrap">
            <table className="admin-event-table">
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Schedule</th>
                  <th scope="col">Price</th>
                  <th scope="col">Seat field · sample</th>
                  <th scope="col">Operations</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((event) => (
                  <tr
                    className={`admin-event-row${selectedEvent?.id === event.id ? ' selected' : ''}`}
                    key={event.id}
                    onClick={() => setSelectedEventId(event.id)}
                  >
                    <td>
                      <button
                        className="admin-event-name-cell"
                        type="button"
                        aria-label={`Select event ${event.detailTitle ?? event.title}`}
                        aria-pressed={selectedEvent?.id === event.id}
                      >
                        <img src={event.image} alt="" />
                        <div className="admin-event-name-copy">
                          <span>{event.code} · {event.category}</span>
                          <strong>{event.detailTitle ?? event.title}</strong>
                          <span className="admin-event-venue">{event.venue}</span>
                        </div>
                      </button>
                    </td>
                    <td>{event.detailDateLabel}</td>
                    <td>{formatPrice(event.price)}</td>
                    <td>
                      <span className="admin-sample-value">{event.seats} · sample</span>
                      <small className="admin-cell-caption">Not live availability</small>
                    </td>
                    <td>
                      <span className="admin-unavailable-value">Status unavailable</span>
                      <small className="admin-cell-caption">Bookings / capacity unavailable</small>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          className="admin-text-action"
                          type="button"
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation()
                            openEditPreview(event, clickEvent.currentTarget)
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className="admin-text-action danger"
                          type="button"
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation()
                            returnFocusRef.current = clickEvent.currentTarget
                            setPendingDelete(event)
                            setNotice('')
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredEvents.length === 0 && (
              <div className="admin-empty-results">No catalog events match these filters.</div>
            )}
          </div>

          <div className="admin-event-mobile-list">
            {filteredEvents.map((event) => (
              <article
                className={`admin-event-mobile-card${selectedEvent?.id === event.id ? ' selected' : ''}`}
                key={event.id}
              >
                <img src={event.image} alt="" />
                <div className="admin-event-mobile-copy">
                  <div className="admin-event-mobile-topline">
                    <span className="admin-event-code">{event.code}</span>
                    <span className="admin-unavailable-value">Status unavailable</span>
                  </div>
                  <button
                    className="admin-mobile-event-select"
                    type="button"
                    aria-label={`Select event ${event.detailTitle ?? event.title}`}
                    aria-pressed={selectedEvent?.id === event.id}
                    onClick={() => setSelectedEventId(event.id)}
                  >
                    {event.detailTitle ?? event.title}
                  </button>
                  <p>{event.venue} · {event.dateLabel} · {formatPrice(event.price)}</p>
                  <p>Seat field: {event.seats} (sample, not live). Bookings/capacity unavailable.</p>
                  <div className="admin-event-mobile-actions">
                    <button
                      className="admin-text-action"
                      type="button"
                      onClick={(clickEvent) => openEditPreview(event, clickEvent.currentTarget)}
                    >
                      Edit preview
                    </button>
                    <button
                      className="admin-text-action danger"
                      type="button"
                      onClick={(clickEvent) => {
                        returnFocusRef.current = clickEvent.currentTarget
                        setPendingDelete(event)
                        setNotice('')
                      }}
                    >
                      Delete preview
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {filteredEvents.length === 0 && (
              <div className="admin-empty-results">No catalog events match these filters.</div>
            )}
          </div>
        </div>

        <aside className="admin-panel admin-selected-event" aria-label="Selected catalog event">
          {selectedEvent ? (
            <>
              <div className="admin-selected-event-image">
                <img src={selectedEvent.image} alt={selectedEvent.imageAlt} />
                <span>{selectedEvent.code} · CATALOG SAMPLE</span>
              </div>
              <div className="admin-selected-event-body">
                <h2>{selectedEvent.detailTitle ?? selectedEvent.title}</h2>
                <p>{selectedEvent.venue} · {selectedEvent.location} · {selectedEvent.detailDateLabel}</p>
                {selectedEvent.description?.[0] && <p>{selectedEvent.description[0]}</p>}
                <div className="admin-selected-event-data">
                  <div>
                    <span>Ticket Price · Catalog</span>
                    <span>{formatPrice(selectedEvent.price)}</span>
                  </div>
                  <div>
                    <span>Seat Field · Sample</span>
                    <span>{selectedEvent.seats} · not live</span>
                  </div>
                  <div>
                    <span>Operational Status</span>
                    <span>Unavailable</span>
                  </div>
                  <div>
                    <span>Bookings / Capacity</span>
                    <span>Unavailable</span>
                  </div>
                </div>
                <div className="admin-notice">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>This is local catalog data. No live inventory or operational state is connected.</span>
                </div>
              </div>
            </>
          ) : (
            <div className="admin-unavailable-panel">
              <h2>No matching event selected</h2>
              <p>Adjust the search or category filter to view a local catalog entry.</p>
            </div>
          )}
        </aside>
      </section>

      {pendingDelete && (
        <div className="admin-dialog-backdrop">
          <section
            ref={deleteDialogRef}
            className="admin-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-preview-title"
            aria-describedby="delete-preview-description"
            onKeyDown={(event) => handleDialogKeyDown(event, () => setPendingDelete(null))}
          >
            <span className="admin-eyebrow">PREVIEW ONLY</span>
            <h2 id="delete-preview-title">Delete event from catalog?</h2>
            <p id="delete-preview-description">
              This previews deleting {pendingDelete.code}. Confirming will not remove it or change the shared event catalog.
            </p>
            <div className="admin-dialog-actions">
              <button type="button" onClick={() => setPendingDelete(null)}>Keep Event</button>
              <button className="admin-dialog-confirm" type="button" onClick={confirmDeletePreview}>Confirm Preview</button>
            </div>
          </section>
        </div>
      )}

      {editingEvent && (
        <div className="admin-dialog-backdrop">
          <form
            ref={editDialogRef}
            className="admin-dialog admin-edit-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-preview-title"
            aria-describedby="edit-preview-description"
            onKeyDown={(event) => handleDialogKeyDown(event, () => setEditingEvent(null))}
            onSubmit={submitEditPreview}
          >
            <span className="admin-eyebrow">NON-PERSISTENT EDIT PREVIEW</span>
            <h2 id="edit-preview-title">Edit event details</h2>
            <p id="edit-preview-description">
              Changes in this form are temporary preview values only. They will not update the catalog.
            </p>
            <label>
              Event title
              <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} />
            </label>
            <label>
              Venue
              <input value={draftVenue} onChange={(event) => setDraftVenue(event.target.value)} />
            </label>
            <label>
              Ticket price
              <input value={draftPrice} inputMode="decimal" onChange={(event) => setDraftPrice(event.target.value)} />
            </label>
            <div className="admin-dialog-actions">
              <button type="button" onClick={() => setEditingEvent(null)}>Cancel</button>
              <button className="admin-dialog-confirm" type="submit">Preview Changes</button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminEventManagement
