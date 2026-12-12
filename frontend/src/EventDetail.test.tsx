import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import EventDetail from './EventDetail'
import { AuthProvider } from './auth/AuthContext'
import { saveSession } from './api/session'
import { createBooking } from './api/bookings'
import { getEvent, getEventSeatLayout, type EventSeatLayout } from './api/events'
import type { ApiEvent } from './api/events'

vi.mock('./api/events', () => ({
  getEvent: vi.fn(),
  getEventSeatLayout: vi.fn(),
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
}))
vi.mock('./api/bookings', () => ({ createBooking: vi.fn(), listMyBookings: vi.fn(), cancelBooking: vi.fn() }))

const event: ApiEvent = {
  id: 'event-1',
  event_code: 'EVT-001',
  name: 'Nocturne Symphony: Glass & Brass',
  venue: 'Silk Street, London EC2Y 8DS',
  category: 'music',
  event_datetime: '2027-05-21T19:30:00Z',
  ticket_price: '85.00',
  available_seats: 18,
  booking_mode: 'legacy_aggregate',
}

const secondEvent: ApiEvent = {
  ...event,
  id: 'event-2',
  event_code: 'EVT-002',
  name: 'Analog Light Pavilion',
}

const assignedEvent: ApiEvent = {
  ...event,
  booking_mode: 'assigned_seats',
  available_seats: 2,
}

const assignedLayout: EventSeatLayout = {
  event_id: assignedEvent.id,
  booking_mode: 'assigned_seats',
  seats: [
    { id: 'seat-a1', row_label: 'A', seat_number: 1, status: 'available' },
    { id: 'seat-a2', row_label: 'A', seat_number: 2, status: 'available' },
    { id: 'seat-a3', row_label: 'A', seat_number: 3, status: 'booked' },
    { id: 'seat-b1', row_label: 'B', seat_number: 1, status: 'retired' },
  ],
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getEvent).mockResolvedValue(event)
})

function renderEvent(path: string, authenticated = true) {
  if (authenticated) saveSession({ accessToken: 'customer-token', role: 'CUSTOMER' })
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/events/:eventId" element={<EventDetail />} />
          <Route path="/sign-in" element={<p>Sign-in destination</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

function renderNavigableEvent(path: string) {
  saveSession({ accessToken: 'customer-token', role: 'CUSTOMER' })
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <nav>
          <Link to="/events/event-2">Open second event</Link>
        </nav>
        <Routes>
          <Route path="/events/:eventId" element={<EventDetail />} />
          <Route path="/sign-in" element={<p>Sign-in destination</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Event detail and booking', () => {
  it('renders event details and backend-provided live availability', async () => {
    renderEvent('/events/event-1')

    expect(await screen.findByRole('heading', { name: event.name })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'About the experience' })).toBeInTheDocument()
    expect(screen.getByText(event.venue)).toBeInTheDocument()
    expect(screen.getByText('18 SEATS AVAILABLE')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Book Tickets · ₹85.00' })).toBeEnabled()
  })

  it('updates totals and rejects non-whole or unavailable quantities', async () => {
    const user = userEvent.setup()
    renderEvent('/events/event-1')

    const quantity = await screen.findByRole('spinbutton', { name: 'Ticket quantity' })
    await user.click(screen.getByRole('button', { name: 'Increase ticket quantity' }))

    expect(quantity).toHaveValue(2)
    expect(screen.getByRole('button', { name: 'Book Tickets · ₹170.00' })).toBeEnabled()

    await user.clear(quantity)
    await user.type(quantity, '19')
    expect(screen.getByRole('alert')).toHaveTextContent('Only 18 seats are available for this event.')
    expect(screen.getByRole('button', { name: /^Book Tickets/ })).toBeDisabled()

    await user.clear(quantity)
    await user.type(quantity, '1.5')
    expect(screen.getByRole('alert')).toHaveTextContent('Quantity must be a whole number of at least 1.')
  })

  it('books through the API and refreshes the available seat count', async () => {
    vi.mocked(createBooking).mockResolvedValue({
      id: 'booking-1',
      user_id: 'customer-1',
      event_id: event.id,
      event: { id: event.id, event_code: event.event_code, name: event.name, event_datetime: event.event_datetime },
      tickets: 2,
      total_price: '170.00',
      booked_at: '2026-03-01T10:00:00Z',
      status: 'confirmed',
      seats: [],
    })
    vi.mocked(getEvent)
      .mockResolvedValueOnce(event)
      .mockResolvedValueOnce({ ...event, available_seats: 16 })
    const user = userEvent.setup()
    renderEvent('/events/event-1')

    await user.click(await screen.findByRole('button', { name: 'Increase ticket quantity' }))
    await user.click(screen.getByRole('button', { name: 'Book Tickets · ₹170.00' }))

    expect(createBooking).toHaveBeenCalledWith(event.id, 2)
    expect(await screen.findByRole('status')).toHaveTextContent('Booking confirmed for 2 tickets. Total: ₹170.00.')
    expect(screen.getByText('16 SEATS AVAILABLE')).toBeInTheDocument()
  })

  it('loads real numbered seats, allows multiple selection, and books selected seat IDs', async () => {
    vi.mocked(getEvent).mockResolvedValue(assignedEvent)
    vi.mocked(getEventSeatLayout).mockResolvedValue(assignedLayout)
    vi.mocked(createBooking).mockResolvedValue({
      id: 'booking-seat-1',
      user_id: 'customer-1',
      event_id: assignedEvent.id,
      event: {
        id: assignedEvent.id,
        event_code: assignedEvent.event_code,
        name: assignedEvent.name,
        event_datetime: assignedEvent.event_datetime,
      },
      tickets: 2,
      total_price: '170.00',
      booked_at: '2026-03-01T10:00:00Z',
      status: 'confirmed',
      seats: [
        { seat_id: 'seat-a1', row_label: 'A', seat_number: 1 },
        { seat_id: 'seat-a2', row_label: 'A', seat_number: 2 },
      ],
    })
    const user = userEvent.setup()
    renderEvent('/events/event-1')

    await user.click(await screen.findByRole('button', { name: 'Seat A1, available' }))
    await user.click(screen.getByRole('button', { name: 'Seat A2, available' }))

    expect(screen.getByRole('button', { name: 'Seat A3, booked' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Seat B1, retired' })).toBeDisabled()
    expect(screen.getByText('A1, A2 (2 × ₹85.00)')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reserve Seats · ₹170.00' }))

    expect(createBooking).toHaveBeenCalledWith(assignedEvent.id, ['seat-a1', 'seat-a2'])
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Booking confirmed for A1, A2. Total: ₹170.00.',
    )
  })

  it('refreshes seat availability and reports a 409-style unavailable-seat conflict', async () => {
    vi.mocked(getEvent).mockResolvedValue(assignedEvent)
    vi.mocked(getEventSeatLayout)
      .mockResolvedValueOnce(assignedLayout)
      .mockResolvedValueOnce({
        ...assignedLayout,
        seats: assignedLayout.seats.map((seat) => (
          seat.id === 'seat-a1' ? { ...seat, status: 'booked' } : seat
        )),
      })
    vi.mocked(createBooking).mockRejectedValue(
      new Error('One or more selected seats are no longer available.'),
    )
    const user = userEvent.setup()
    renderEvent('/events/event-1')

    await user.click(await screen.findByRole('button', { name: 'Seat A1, available' }))
    await user.click(screen.getByRole('button', { name: 'Reserve Seats · ₹85.00' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'One or more selected seats are no longer available.',
    )
    expect(await screen.findByRole('button', { name: 'Seat A1, booked' })).toBeDisabled()
  })

  it('keeps the successful booking confirmation if the availability refresh fails', async () => {
    vi.mocked(createBooking).mockResolvedValue({
      id: 'booking-1',
      user_id: 'customer-1',
      event_id: event.id,
      event: { id: event.id, event_code: event.event_code, name: event.name, event_datetime: event.event_datetime },
      tickets: 1,
      total_price: '85.00',
      booked_at: '2026-03-01T10:00:00Z',
      status: 'confirmed',
      seats: [],
    })
    vi.mocked(getEvent).mockResolvedValueOnce(event).mockRejectedValueOnce(new Error('Refresh failed'))
    const user = userEvent.setup()
    renderEvent('/events/event-1')

    await user.click(await screen.findByRole('button', { name: 'Book Tickets · ₹85.00' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Booking confirmed for 1 ticket. Total: ₹85.00.')
    expect(screen.getByRole('alert')).toHaveTextContent('Booking confirmed, but availability could not be refreshed.')
  })

  it('redirects guests to sign in before booking', async () => {
    const user = userEvent.setup()
    renderEvent('/events/event-1', false)

    await user.click(await screen.findByRole('button', { name: 'Sign In to Book · ₹85.00' }))
    expect(await screen.findByText('Sign-in destination')).toBeInTheDocument()
    expect(createBooking).not.toHaveBeenCalled()
  })

  it('does not substitute event data when the event is unavailable', async () => {
    vi.mocked(getEvent).mockRejectedValue(new Error('This event is no longer available.'))
    renderEvent('/events/missing')

    expect(await screen.findByRole('heading', { name: 'Event not found.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Back to Eventra Atlas/ })).toHaveAttribute('href', '/#atlas')
  })

  it('hides the previous event and booking controls while loading a different route event', async () => {
    const pendingEvent = deferred<ApiEvent>()
    vi.mocked(getEvent)
      .mockResolvedValueOnce(event)
      .mockReturnValueOnce(pendingEvent.promise)
    const user = userEvent.setup()
    renderNavigableEvent('/events/event-1')

    expect(await screen.findByRole('heading', { name: event.name })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Open second event' }))

    expect(screen.getByRole('status')).toHaveTextContent('Loading event details')
    expect(screen.queryByRole('heading', { name: event.name })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Book Tickets/ })).not.toBeInTheDocument()

    pendingEvent.resolve(secondEvent)
    expect(await screen.findByRole('heading', { name: secondEvent.name })).toBeInTheDocument()
  })

  it('does not show or book the previous event when the new route event fails to load', async () => {
    vi.mocked(getEvent)
      .mockResolvedValueOnce(event)
      .mockRejectedValueOnce(new Error('This event is no longer available.'))
    const user = userEvent.setup()
    renderNavigableEvent('/events/event-1')

    expect(await screen.findByRole('heading', { name: event.name })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Open second event' }))

    expect(await screen.findByRole('heading', { name: 'Event not found.' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('This event is no longer available.')
    expect(screen.queryByRole('heading', { name: event.name })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Book Tickets/ })).not.toBeInTheDocument()
    expect(createBooking).not.toHaveBeenCalled()
  })

  it('ignores an older event response that resolves after the current route event', async () => {
    const olderEventRequest = deferred<ApiEvent>()
    const currentEventRequest = deferred<ApiEvent>()
    vi.mocked(getEvent)
      .mockReturnValueOnce(olderEventRequest.promise)
      .mockReturnValueOnce(currentEventRequest.promise)
    const user = userEvent.setup()
    renderNavigableEvent('/events/event-1')

    expect(screen.getByRole('status')).toHaveTextContent('Loading event details')
    await user.click(screen.getByRole('link', { name: 'Open second event' }))
    currentEventRequest.resolve(secondEvent)

    expect(await screen.findByRole('heading', { name: secondEvent.name })).toBeInTheDocument()
    await act(async () => {
      olderEventRequest.resolve(event)
      await olderEventRequest.promise
    })

    expect(screen.getByRole('heading', { name: secondEvent.name })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: event.name })).not.toBeInTheDocument()
  })
})
