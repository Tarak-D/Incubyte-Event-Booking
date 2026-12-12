import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, Info, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { deleteEvent, listEvents, updateEvent, type ApiEvent, type EventWritePayload } from './api/events'
import { getApiErrorMessage } from './api/client'
import { formatCurrency } from './utils/currency'
import AdminLayout from './AdminLayout'

const dialogFocusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
const imageForCategory: Record<string, string> = {
  arts: '/assets/images/event_art_pavilion.jpg',
  music: '/assets/images/featured_symphony.jpg',
  sports: '/assets/images/event_night_marathon.jpg',
  technology: '/assets/images/event_tech_summit.jpg',
  conference: '/assets/images/event_tech_summit.jpg',
  theatre: '/assets/images/event_theatre_stage.jpg',
}

type InventoryEvent = ApiEvent & {
  title: string
  detailTitle: string
  code: string
  dateLabel: string
  detailDateLabel: string
  price: number
  seats: number
  image: string
  imageAlt: string
}

function toInventoryEvent(event: ApiEvent): InventoryEvent {
  const date = new Date(event.event_datetime)
  return {
    ...event,
    title: event.name,
    detailTitle: event.name,
    code: event.event_code,
    dateLabel: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    detailDateLabel: date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }),
    price: Number(event.ticket_price),
    seats: event.available_seats,
    image: imageForCategory[event.category.toLowerCase()] ?? '/assets/images/hero_aerial_city.jpg',
    imageAlt: `${event.name} at ${event.venue}`,
  }
}

function getNavigationNotice(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('notice' in state)) return ''
  return typeof state.notice === 'string' ? state.notice : ''
}

function AdminEventManagement() {
  const location = useLocation()
  const [events, setEvents] = useState<InventoryEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isMutating, setIsMutating] = useState(false)
  const [apiError, setApiError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('ALL')
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [notice, setNotice] = useState(() => getNavigationNotice(location.state))
  const [pendingDelete, setPendingDelete] = useState<InventoryEvent | null>(null)
  const [editingEvent, setEditingEvent] = useState<InventoryEvent | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftVenue, setDraftVenue] = useState('')
  const [draftPrice, setDraftPrice] = useState('')
  const deleteDialogRef = useRef<HTMLElement | null>(null)
  const editDialogRef = useRef<HTMLFormElement | null>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    let active = true
    listEvents()
      .then((result) => {
        if (!active) return
        const mapped = result.map(toInventoryEvent)
        setEvents(mapped)
        setSelectedEventId(mapped[0]?.id ?? null)
      })
      .catch((error: unknown) => {
        if (active) setApiError(getApiErrorMessage(error, 'Events could not be loaded.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  const categories = Array.from(new Set(events.map((event) => event.category)))
  const filteredEvents = events.filter((event) => {
    const searchText = `${event.code} ${event.title} ${event.detailTitle ?? ''} ${event.venue}`.toLowerCase()
    return searchText.includes(query.trim().toLowerCase()) && (category === 'ALL' || event.category === category)
  })
  const selectedEvent = filteredEvents.find((event) => event.id === selectedEventId) ?? filteredEvents[0]

  function openEdit(event: InventoryEvent, trigger: HTMLElement) {
    returnFocusRef.current = trigger
    setNotice('')
    setApiError('')
    setEditingEvent(event)
    setDraftTitle(event.detailTitle ?? event.title)
    setDraftVenue(event.venue)
    setDraftPrice(event.ticket_price)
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

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingEvent) return

    setIsMutating(true)
    setApiError('')
    try {
      const payload: EventWritePayload = {
        event_code: editingEvent.event_code,
        name: draftTitle.trim(),
        venue: draftVenue.trim(),
        category: editingEvent.category,
        event_datetime: editingEvent.event_datetime,
        ticket_price: draftPrice,
        available_seats: editingEvent.available_seats,
      }
      const updated = toInventoryEvent(await updateEvent(editingEvent.id, payload))
      setEvents((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSelectedEventId(updated.id)
      setNotice(`${updated.event_code} was updated.`)
      setEditingEvent(null)
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Event changes could not be saved.'))
    } finally {
      setIsMutating(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setIsMutating(true)
    setApiError('')
    try {
      const deleted = pendingDelete
      await deleteEvent(deleted.id)
      setEvents((current) => current.filter((event) => event.id !== deleted.id))
      setSelectedEventId((current) => current === deleted.id ? null : current)
      setNotice(`${deleted.event_code} was deleted.`)
      setPendingDelete(null)
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Event could not be deleted.'))
    } finally {
      setIsMutating(false)
    }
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
      {apiError && <div className="admin-notice admin-publish-feedback" role="alert">{apiError}</div>}
      {isLoading && <div className="admin-notice" role="status">Loading events from Eventra…</div>}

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
        <span className="admin-preview-badge">Live Eventra catalog</span>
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
                  <th scope="col">Available seats</th>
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
                    <td>{formatCurrency(event.price)}</td>
                    <td>
                      <span className="admin-sample-value">{event.available_seats}</span>
                      <small className="admin-cell-caption">Live availability</small>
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
                            openEdit(event, clickEvent.currentTarget)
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
                            setApiError('')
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
            {!isLoading && filteredEvents.length === 0 && (
              <div className="admin-empty-results">
                {apiError ? 'Events could not be loaded.' : 'No upcoming events match these filters.'}
              </div>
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
                  <p>{event.venue} · {event.dateLabel} · {formatCurrency(event.price)}</p>
                  <p>Available seats: {event.available_seats} · live API value. Booking details unavailable.</p>
                  <div className="admin-event-mobile-actions">
                    <button
                      className="admin-text-action"
                      type="button"
                      onClick={(clickEvent) => openEdit(event, clickEvent.currentTarget)}
                    >
                      Edit
                    </button>
                    <button
                      className="admin-text-action danger"
                      type="button"
                      onClick={(clickEvent) => {
                        returnFocusRef.current = clickEvent.currentTarget
                        setApiError('')
                        setPendingDelete(event)
                        setNotice('')
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {!isLoading && filteredEvents.length === 0 && (
              <div className="admin-empty-results">
                {apiError ? 'Events could not be loaded.' : 'No upcoming events match these filters.'}
              </div>
            )}
          </div>
        </div>

        <aside className="admin-panel admin-selected-event" aria-label="Selected catalog event">
          {selectedEvent ? (
            <>
              <div className="admin-selected-event-image">
                <img src={selectedEvent.image} alt={selectedEvent.imageAlt} />
                <span>{selectedEvent.code} · LIVE EVENT</span>
              </div>
              <div className="admin-selected-event-body">
                <h2>{selectedEvent.detailTitle ?? selectedEvent.title}</h2>
                <p>{selectedEvent.venue} · {selectedEvent.detailDateLabel}</p>
                <div className="admin-selected-event-data">
                  <div>
                    <span>Ticket Price · Catalog</span>
                    <span>{formatCurrency(selectedEvent.price)}</span>
                  </div>
                  <div>
                    <span>Available Seats</span>
                    <span>{selectedEvent.available_seats} · live</span>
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
                  <span>Availability is live. Booking records and capacity are not provided by this endpoint.</span>
                </div>
              </div>
            </>
          ) : (
            <div className="admin-unavailable-panel">
              <h2>No matching event selected</h2>
              <p>Adjust the search or category filter to view an event.</p>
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
            <span className="admin-eyebrow">DELETE EVENT</span>
            <h2 id="delete-preview-title">Delete event?</h2>
            <p id="delete-preview-description">
              Delete {pendingDelete.code} from Eventra? Events with booking history cannot be deleted.
            </p>
            <div className="admin-dialog-actions">
              <button type="button" disabled={isMutating} onClick={() => setPendingDelete(null)}>Keep Event</button>
              <button className="admin-dialog-confirm" type="button" disabled={isMutating} onClick={() => void confirmDelete()}>
                {isMutating ? 'Deleting…' : 'Delete Event'}
              </button>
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
            onSubmit={(event) => void submitEdit(event)}
          >
            <span className="admin-eyebrow">EDIT EVENT</span>
            <h2 id="edit-preview-title">Edit event details</h2>
            <p id="edit-preview-description">
              Changes are saved to the Eventra event catalog.
            </p>
            <label>
              Event title
              <input required value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} />
            </label>
            <label>
              Venue
              <input required value={draftVenue} onChange={(event) => setDraftVenue(event.target.value)} />
            </label>
            <label>
              Ticket price
              <input type="number" min="0.01" step="0.01" required value={draftPrice} onChange={(event) => setDraftPrice(event.target.value)} />
            </label>
            <div className="admin-dialog-actions">
              <button type="button" disabled={isMutating} onClick={() => setEditingEvent(null)}>Cancel</button>
              <button className="admin-dialog-confirm" type="submit" disabled={isMutating}>
                {isMutating ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
            {apiError && <p role="alert">{apiError}</p>}
          </form>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminEventManagement
