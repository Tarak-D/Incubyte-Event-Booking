import { useEffect, useState, type FormEvent } from 'react'
import { Info, LayoutGrid, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import { getApiErrorMessage } from './api/client'
import {
  addEventSeats,
  configureEventSeats,
  getEventSeatLayout,
  listEvents,
  removeEventSeat,
  type ApiEvent,
  type EventSeat,
  type EventSeatLayout,
  type SeatLayoutEntry,
} from './api/events'

const maximumSeatCount = 2_147_483_647
const maximumConfiguredSeats = 10_000

function formatEventDate(value: string): string {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function seatKey(rowLabel: string, seatNumber: number): string {
  return `${rowLabel.trim().toUpperCase()}:${seatNumber}`
}

function parseSeatLayout(value: string): SeatLayoutEntry[] {
  const entries: SeatLayoutEntry[] = []
  const seen = new Set<string>()
  const rows = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

  if (rows.length === 0) throw new Error('Enter at least one row and seat number.')

  for (const row of rows) {
    const separator = row.indexOf(':')
    if (separator <= 0 || separator === row.length - 1) {
      throw new Error('Use one row per line, for example: A: 1, 2, 3.')
    }

    const rowLabel = row.slice(0, separator).trim().toUpperCase()
    if (!rowLabel || rowLabel.length > 16) {
      throw new Error('Row labels must be between 1 and 16 characters.')
    }
    const seatNumbers = row.slice(separator + 1).split(',').map((item) => item.trim())
    if (seatNumbers.some((item) => !/^\d+$/.test(item))) {
      throw new Error(`Enter positive whole seat numbers for row ${rowLabel}.`)
    }

    for (const item of seatNumbers) {
      const seatNumber = Number(item)
      const key = seatKey(rowLabel, seatNumber)
      if (!Number.isSafeInteger(seatNumber) || seatNumber < 1 || seatNumber > maximumSeatCount) {
        throw new Error('Seat numbers must be positive whole numbers.')
      }
      if (seen.has(key)) throw new Error(`Seat ${rowLabel}${seatNumber} appears more than once.`)
      seen.add(key)
      entries.push({ row_label: rowLabel, seat_number: seatNumber })
      if (entries.length > maximumConfiguredSeats) {
        throw new Error(`Configure no more than ${maximumConfiguredSeats} seats at a time.`)
      }
    }
  }
  return entries
}

function serializeSeatLayout(seats: EventSeat[]): string {
  const rows = new Map<string, number[]>()
  for (const seat of seats.filter((item) => item.status !== 'retired')) {
    rows.set(seat.row_label, [...(rows.get(seat.row_label) ?? []), seat.seat_number])
  }
  return [...rows.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([row, numbers]) => `${row}: ${numbers.sort((left, right) => left - right).join(', ')}`)
    .join('\n')
}

function groupSeatsByRow(seats: EventSeat[]): [string, EventSeat[]][] {
  const rows = new Map<string, EventSeat[]>()
  for (const seat of seats) {
    rows.set(seat.row_label, [...(rows.get(seat.row_label) ?? []), seat])
  }
  return [...rows.entries()].sort(([left], [right]) => left.localeCompare(right))
}

function AdminSeatExplorer() {
  const [events, setEvents] = useState<ApiEvent[]>([])
  const [selectedEventId, setSelectedEventId] = useState('')
  const [seatLayout, setSeatLayout] = useState<EventSeatLayout | null>(null)
  const [seatLayoutText, setSeatLayoutText] = useState('')
  const [seatQuantity, setSeatQuantity] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingLayoutState, setIsLoadingLayout] = useState(false)
  const [isAddingSeats, setIsAddingSeats] = useState(false)
  const [isSavingLayout, setIsSavingLayout] = useState(false)
  const [removingSeatId, setRemovingSeatId] = useState<string | null>(null)
  const [loadError, setLoadError] = useState('')
  const [layoutError, setLayoutError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [layoutRetryCount, setLayoutRetryCount] = useState(0)

  useEffect(() => {
    let active = true
    listEvents()
      .then((result) => {
        if (!active) return
        setEvents(result)
        setSelectedEventId((current) => (
          current && result.some((event) => event.id === current)
            ? current
            : result[0]?.id ?? ''
        ))
      })
      .catch((error: unknown) => {
        if (active) setLoadError(getApiErrorMessage(error, 'Events could not be loaded.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => { active = false }
  }, [retryCount])

  useEffect(() => {
    if (!selectedEventId) {
      return
    }

    let active = true
    getEventSeatLayout(selectedEventId)
      .then((layout) => {
        if (!active) return
        setSeatLayout(layout)
        setSeatLayoutText(serializeSeatLayout(layout.seats))
      })
      .catch((error: unknown) => {
        if (active) {
          setSeatLayout(null)
          setLayoutError(getApiErrorMessage(error, 'Seat layout could not be loaded.'))
        }
      })
      .finally(() => {
        if (active) setIsLoadingLayout(false)
      })

    return () => { active = false }
  }, [selectedEventId, layoutRetryCount])

  const selectedEvent = events.find((event) => event.id === selectedEventId)
  const isLoadingLayout = isLoadingLayoutState || Boolean(
    selectedEventId && !layoutError && seatLayout?.event_id !== selectedEventId,
  )
  const isAssignedSeatMode = selectedEvent?.booking_mode === 'assigned_seats'
  const availableSeats = seatLayout?.seats.filter((seat) => seat.status === 'available').length
  const bookedSeats = seatLayout?.seats.filter((seat) => seat.status === 'booked').length
  const activeSeatCount = seatLayout?.seats.filter((seat) => seat.status !== 'retired').length

  function retryLoadingEvents() {
    setIsLoading(true)
    setLoadError('')
    setActionError('')
    setRetryCount((current) => current + 1)
  }

  function retryLoadingLayout() {
    setLayoutError('')
    setLayoutRetryCount((current) => current + 1)
  }

  async function handleAddSeats(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError('')
    setNotice('')

    const quantity = Number(seatQuantity)
    if (
      !seatQuantity.trim() ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > maximumSeatCount
    ) {
      setActionError('Enter a positive whole number of seats to add.')
      return
    }
    if (!selectedEvent) return

    setIsAddingSeats(true)
    try {
      const result = await addEventSeats(selectedEvent.id, quantity)
      setEvents((current) => current.map((item) => (
        item.id === result.id
          ? { ...item, available_seats: result.available_seats }
          : item
      )))
      setSeatQuantity('')

      try {
        const refreshedEvents = await listEvents()
        setEvents(refreshedEvents)
        const refreshedSelection = refreshedEvents.find((item) => item.id === result.id)
        setSelectedEventId((current) => (
          current && refreshedEvents.some((item) => item.id === current)
            ? current
            : refreshedEvents[0]?.id ?? ''
        ))
        setNotice(
          refreshedSelection
            ? `Availability updated. ${refreshedSelection.available_seats} seats available.`
            : `Seats added. The API confirmed ${result.available_seats} available seats.`,
        )
      } catch (error: unknown) {
        setActionError(
          `Seats were added successfully; the API confirmed ${result.available_seats} available seats, but the event list could not be refreshed: ${getApiErrorMessage(error, 'Refresh failed.')}`,
        )
      }
    } catch (error: unknown) {
      setActionError(getApiErrorMessage(error, 'Seats could not be added to this event.'))
    } finally {
      setIsAddingSeats(false)
    }
  }

  async function handleConfigureSeats(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError('')
    setNotice('')
    if (!selectedEvent || !seatLayout) return

    let entries: SeatLayoutEntry[]
    try {
      entries = parseSeatLayout(seatLayoutText)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Seat layout is invalid.')
      return
    }

    const requestedKeys = new Set(entries.map((entry) => seatKey(entry.row_label, entry.seat_number)))
    const omittedBookedSeat = seatLayout.seats.find(
      (seat) => seat.status === 'booked' && !requestedKeys.has(seatKey(seat.row_label, seat.seat_number)),
    )
    if (omittedBookedSeat) {
      setActionError(`Booked seat ${omittedBookedSeat.row_label}${omittedBookedSeat.seat_number} cannot be removed.`)
      return
    }
    const reactivatedSeat = seatLayout.seats.find(
      (seat) => seat.status === 'retired' && requestedKeys.has(seatKey(seat.row_label, seat.seat_number)),
    )
    if (reactivatedSeat) {
      setActionError(`Retired seat ${reactivatedSeat.row_label}${reactivatedSeat.seat_number} cannot be reactivated.`)
      return
    }

    setIsSavingLayout(true)
    try {
      const result = await configureEventSeats(selectedEvent.id, entries)
      setSeatLayout(result)
      setSeatLayoutText(serializeSeatLayout(result.seats))
      const availableCount = result.seats.filter((seat) => seat.status === 'available').length
      setEvents((current) => current.map((item) => (
        item.id === result.event_id
          ? {
              ...item,
              available_seats: availableCount,
              booking_mode: result.booking_mode,
            }
          : item
      )))
      setNotice(`Seat layout saved. ${availableCount} seat${availableCount === 1 ? ' is' : 's are'} available.`)
    } catch (error: unknown) {
      setActionError(getApiErrorMessage(error, 'Seat layout could not be saved.'))
    } finally {
      setIsSavingLayout(false)
    }
  }

  async function handleRemoveSeat(seat: EventSeat) {
    if (!selectedEvent || seat.status !== 'available') return
    setActionError('')
    setNotice('')
    setRemovingSeatId(seat.id)
    try {
      const result = await removeEventSeat(selectedEvent.id, seat.id)
      setEvents((current) => current.map((item) => (
        item.id === selectedEvent.id
          ? { ...item, available_seats: result.available_seats }
          : item
      )))
      setNotice(
        result.retired
          ? `Seat ${seat.row_label}${seat.seat_number} was retired to preserve booking history.`
          : `Seat ${seat.row_label}${seat.seat_number} was removed.`,
      )
      try {
        const refreshedLayout = await getEventSeatLayout(selectedEvent.id)
        setSeatLayout(refreshedLayout)
        setSeatLayoutText(serializeSeatLayout(refreshedLayout.seats))
      } catch (refreshError: unknown) {
        setLayoutError(
          `Seat removal succeeded, but the layout could not be refreshed: ${getApiErrorMessage(refreshError, 'Refresh failed.')}`,
        )
      }
    } catch (error: unknown) {
      setActionError(getApiErrorMessage(error, 'Seat could not be removed.'))
    } finally {
      setRemovingSeatId(null)
    }
  }

  return (
    <AdminLayout
      activePage="seats"
      title="Seat Management"
      headerAction={<span className="admin-seat-header-status">Availability · live event data</span>}
    >
      {isLoading ? (
        <section className="admin-panel admin-seat-empty-state" role="status">
          <div className="admin-seat-empty-icon" aria-hidden="true"><LayoutGrid size={24} /></div>
          <h2>Loading events</h2>
          <p>Retrieving current events from the Eventra API.</p>
        </section>
      ) : loadError ? (
        <section className="admin-panel admin-seat-empty-state" role="alert">
          <div className="admin-seat-empty-icon" aria-hidden="true"><Info size={24} /></div>
          <h2>Events could not be loaded</h2>
          <p>{loadError}</p>
          <button className="admin-seat-add-button" type="button" onClick={retryLoadingEvents}>
            Retry loading events
          </button>
        </section>
      ) : events.length === 0 ? (
        <section className="admin-panel admin-seat-empty-state" role="status">
          <div className="admin-seat-empty-icon" aria-hidden="true"><LayoutGrid size={24} /></div>
          <h2>No events are currently available. Publish an event to begin managing capacity.</h2>
          <Link className="admin-profile-return-link" to="/admin/events/new">Publish an event</Link>
        </section>
      ) : (
        <>
          <section className="admin-seat-controls" aria-label="Event selection and capacity actions">
            <label className="admin-seat-event-field">
              <span>Select Event</span>
              <select
                aria-label="Select event"
                value={selectedEventId}
                disabled={isAddingSeats || isSavingLayout || Boolean(removingSeatId)}
                onChange={(changeEvent) => {
                  setSelectedEventId(changeEvent.target.value)
                  setIsLoadingLayout(true)
                  setSeatLayout(null)
                  setSeatLayoutText('')
                  setLayoutError('')
                  setActionError('')
                  setNotice('')
                }}
              >
                {events.map((event) => (
                  <option value={event.id} key={event.id}>
                    {event.name} — {event.venue} ({formatEventDate(event.event_datetime)})
                  </option>
                ))}
              </select>
            </label>

            {selectedEvent?.booking_mode === 'legacy_aggregate' && (
              <form className="admin-seat-add-form" noValidate onSubmit={handleAddSeats}>
                <label className="admin-seat-quantity-field">
                  <span>Seats to add</span>
                  <input
                    type="number"
                    aria-label="Seats to add"
                    min="1"
                    max={maximumSeatCount}
                    step="1"
                    required
                    value={seatQuantity}
                    disabled={isAddingSeats || !selectedEvent}
                    onChange={(changeEvent) => {
                      setSeatQuantity(changeEvent.target.value)
                      setActionError('')
                      setNotice('')
                    }}
                  />
                </label>
                <button className="admin-seat-add-button" type="submit" disabled={isAddingSeats || !selectedEvent}>
                  <Plus size={16} aria-hidden="true" />
                  {isAddingSeats ? 'Adding seats…' : 'Add seats'}
                </button>
              </form>
            )}
          </section>

          {actionError && <p className="admin-seat-action-error" role="alert">{actionError}</p>}
          {notice && <p className="admin-seat-action-notice" role="status">{notice}</p>}

          {selectedEvent && (
            <>
              {isAssignedSeatMode ? (
                <section className="admin-seat-summary" aria-label="Seat summary">
                  <article className="admin-panel admin-seat-summary-card">
                    <span>Configured seats</span><strong>{activeSeatCount ?? '—'}</strong>
                  </article>
                  <article className="admin-panel admin-seat-summary-card">
                    <span>Available seats</span><strong>{availableSeats ?? '—'}</strong>
                  </article>
                  <article className="admin-panel admin-seat-summary-card">
                    <span>Booked seats</span><strong>{bookedSeats ?? '—'}</strong>
                  </article>
                </section>
              ) : (
                <section className="admin-seat-summary" aria-label="Capacity summary">
                  <article className="admin-panel admin-seat-summary-card">
                    <span>Total seats</span><strong>Not stored</strong>
                  </article>
                  <article className="admin-panel admin-seat-summary-card">
                    <span>Available seats</span><strong>{selectedEvent.available_seats}</strong>
                  </article>
                  <article className="admin-panel admin-seat-summary-card">
                    <span>Booked seats</span><strong>Not aggregated</strong>
                  </article>
                </section>
              )}

              <section className="admin-panel admin-seat-layout" aria-label="Selected event seat layout">
                <div className="admin-seat-layout-heading">
                  <div className="admin-seat-event-context">
                    <span className="admin-seat-eyebrow">
                      {isAssignedSeatMode ? 'INDIVIDUAL SEAT INVENTORY' : 'LEGACY AGGREGATE INVENTORY'}
                    </span>
                    <h2>{selectedEvent.venue}</h2>
                    <p>{selectedEvent.name} · {selectedEvent.event_code} · {formatEventDate(selectedEvent.event_datetime)}</p>
                  </div>
                  <span className="admin-seat-data-badge">
                    {isAssignedSeatMode ? 'Assigned seats' : 'No individual layout'}
                  </span>
                </div>

                {isLoadingLayout ? (
                  <p className="admin-seat-layout-message" role="status">Loading current seat layout…</p>
                ) : layoutError ? (
                  <div className="admin-seat-layout-message" role="alert">
                    <p>{layoutError}</p>
                    <button className="admin-seat-add-button" type="button" onClick={retryLoadingLayout}>
                      Retry seat layout
                    </button>
                  </div>
                ) : isAssignedSeatMode && seatLayout ? (
                  <div className="admin-seat-row-list">
                    {groupSeatsByRow(seatLayout.seats).map(([row, seats]) => (
                      <div className="admin-seat-row" key={row}>
                        <strong className="admin-seat-row-label">Row {row}</strong>
                        <div className="admin-seat-row-items">
                          {seats.map((seat) => (
                            <div className={`admin-seat-item admin-seat-item-${seat.status}`} key={seat.id}>
                              <span>{seat.row_label}{seat.seat_number}</span>
                              <small>{seat.status}</small>
                              {seat.status === 'available' && (
                                <button
                                  type="button"
                                  aria-label={`Remove seat ${seat.row_label}${seat.seat_number}`}
                                  disabled={Boolean(removingSeatId) || isSavingLayout}
                                  onClick={() => void handleRemoveSeat(seat)}
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                  {removingSeatId === seat.id ? 'Removing…' : 'Remove'}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                    {seatLayout.seats.length === 0 && (
                      <p className="admin-seat-layout-message">No seats are configured. Add rows below.</p>
                    )}
                  </div>
                ) : (
                  <div className="admin-seat-empty-state">
                    <div className="admin-seat-empty-icon" aria-hidden="true"><LayoutGrid size={24} /></div>
                    <h3>No numbered seats are configured</h3>
                    <p>Enter explicit row labels and seat numbers to switch this event to assigned-seat booking.</p>
                  </div>
                )}

                {!isLoadingLayout && !layoutError && seatLayout && (
                  <form className="admin-seat-config-form" onSubmit={(submitEvent) => void handleConfigureSeats(submitEvent)}>
                    <label className="admin-seat-quantity-field">
                      <span>Seat rows and numbers</span>
                      <textarea
                        aria-label="Seat rows and numbers"
                        placeholder={'A: 1, 2, 3\nB: 1, 2, 3'}
                        value={seatLayoutText}
                        disabled={isSavingLayout || Boolean(removingSeatId)}
                        onChange={(changeEvent) => {
                          setSeatLayoutText(changeEvent.target.value)
                          setActionError('')
                          setNotice('')
                        }}
                      />
                    </label>
                    <p>One row per line; enter only the seat numbers that should remain active. Booked seats are retained and seats with history are retired.</p>
                    <button
                      className="admin-seat-add-button"
                      type="submit"
                      disabled={isSavingLayout || Boolean(removingSeatId)}
                    >
                      {isSavingLayout ? 'Saving layout…' : isAssignedSeatMode ? 'Save seat layout' : 'Configure numbered seats'}
                    </button>
                  </form>
                )}
              </section>
            </>
          )}
        </>
      )}
    </AdminLayout>
  )
}

export default AdminSeatExplorer
