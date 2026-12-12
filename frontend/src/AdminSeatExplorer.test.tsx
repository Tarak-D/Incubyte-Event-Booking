import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminSeatExplorer from './AdminSeatExplorer'
import { AuthProvider } from './auth/AuthContext'
import {
  addEventSeats,
  configureEventSeats,
  getEventSeatLayout,
  listEvents,
  removeEventSeat,
  type ApiEvent,
  type EventSeatLayout,
} from './api/events'

vi.mock('./api/events', () => ({
  addEventSeats: vi.fn(),
  configureEventSeats: vi.fn(),
  getEventSeatLayout: vi.fn(),
  listEvents: vi.fn(),
  removeEventSeat: vi.fn(),
}))

const liveEvents: ApiEvent[] = [
  {
    id: 'a7e04324-1637-4e8d-a330-2f247fb132aa',
    event_code: 'EVT-REAL-001',
    name: 'Customer Created Concert',
    venue: 'City Hall',
    category: 'Music',
    event_datetime: '2027-05-21T19:30:00Z',
    ticket_price: '85.00',
    available_seats: 17,
    booking_mode: 'legacy_aggregate',
  },
  {
    id: 'b3648ed4-51ad-45c1-8cfe-3fc16bdf22bb',
    event_code: 'EVT-REAL-002',
    name: 'Community Design Exhibition',
    venue: 'Riverside Gallery',
    category: 'Arts',
    event_datetime: '2027-06-02T18:00:00Z',
    ticket_price: '40.00',
    available_seats: 41,
    booking_mode: 'legacy_aggregate',
  },
]

const legacyLayout: EventSeatLayout = {
  event_id: liveEvents[0].id,
  booking_mode: 'legacy_aggregate',
  seats: [],
}

const assignedLayout: EventSeatLayout = {
  event_id: liveEvents[0].id,
  booking_mode: 'assigned_seats',
  seats: [
    { id: 'seat-a1', row_label: 'A', seat_number: 1, status: 'available' },
    { id: 'seat-a2', row_label: 'A', seat_number: 2, status: 'booked' },
    { id: 'seat-b1', row_label: 'B', seat_number: 1, status: 'retired' },
  ],
}

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listEvents).mockResolvedValue(liveEvents)
  vi.mocked(addEventSeats).mockResolvedValue({
    id: liveEvents[0].id,
    available_seats: 21,
  })
  vi.mocked(getEventSeatLayout).mockImplementation(async (eventId) => ({
    ...legacyLayout,
    event_id: eventId,
  }))
  vi.mocked(configureEventSeats).mockResolvedValue(assignedLayout)
  vi.mocked(removeEventSeat).mockResolvedValue({
    seat_id: 'seat-a1',
    retired: true,
    available_seats: 0,
  })
})

function renderSeatExplorer() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminSeatExplorer />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('AdminSeatExplorer', () => {
  it('loads real events and does not display the old static catalog', async () => {
    renderSeatExplorer()

    expect(await screen.findByRole('option', { name: /Customer Created Concert/ })).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(2)
    expect(screen.queryByText(/Nocturne Symphony|Analog Light Pavilion|Systems & Cinema Forum|The Glass Meridian|Velvet Room Vinyl Session|Thames Midnight 10K/)).not.toBeInTheDocument()
    expect(listEvents).toHaveBeenCalledOnce()
  })

  it('shows a loading state while the events API request is pending', () => {
    vi.mocked(listEvents).mockReturnValue(new Promise<ApiEvent[]>(() => {}))
    renderSeatExplorer()

    expect(screen.getByRole('status')).toHaveTextContent('Loading events')
  })

  it('shows the API error and retries the event request', async () => {
    const user = userEvent.setup()
    vi.mocked(listEvents)
      .mockRejectedValueOnce(new Error('Cannot reach Eventra right now.'))
      .mockResolvedValueOnce(liveEvents)
    renderSeatExplorer()

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach Eventra right now.')
    await user.click(screen.getByRole('button', { name: 'Retry loading events' }))

    expect(await screen.findByRole('option', { name: /Customer Created Concert/ })).toBeInTheDocument()
    expect(listEvents).toHaveBeenCalledTimes(2)
  })

  it('shows the requested empty state when the API returns no events', async () => {
    vi.mocked(listEvents).mockResolvedValue([])
    renderSeatExplorer()

    expect(await screen.findByText('No events are currently available. Publish an event to begin managing capacity.')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Select event' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Nocturne Symphony|Analog Light Pavilion/)).not.toBeInTheDocument()
  })

  it('selects by backend event ID and displays actual available seats only', async () => {
    const user = userEvent.setup()
    renderSeatExplorer()

    const eventSelect = await screen.findByRole('combobox', { name: 'Select event' })
    await user.selectOptions(eventSelect, liveEvents[1].id)

    expect(eventSelect).toHaveValue(liveEvents[1].id)
    expect(screen.getByRole('heading', { name: 'Riverside Gallery' })).toBeInTheDocument()
    const capacity = screen.getByRole('region', { name: 'Capacity summary' })
    expect(within(capacity).getByText('Not stored')).toBeInTheDocument()
    expect(within(capacity).getByText('Available seats')).toBeInTheDocument()
    expect(within(capacity).getByText('41')).toBeInTheDocument()
    expect(within(capacity).getByText('Not aggregated')).toBeInTheDocument()
    expect(screen.queryByRole('gridcell')).not.toBeInTheDocument()
    expect(screen.queryByText(/Seat [A-Z]-\d+/i)).not.toBeInTheDocument()
  })

  it('adds a validated quantity to the selected backend event and refreshes availability', async () => {
    const user = userEvent.setup()
    const updatedEvents = [
      { ...liveEvents[0], available_seats: 21 },
      liveEvents[1],
    ]
    let resolveRefresh: (events: ApiEvent[]) => void = () => {}
    const refreshRequest = new Promise<ApiEvent[]>((resolve) => {
      resolveRefresh = resolve
    })
    vi.mocked(listEvents)
      .mockResolvedValueOnce(liveEvents)
      .mockReturnValueOnce(refreshRequest)
    renderSeatExplorer()

    const quantity = await screen.findByRole('spinbutton', { name: 'Seats to add' })
    await user.type(quantity, '4')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    await waitFor(() => {
      expect(addEventSeats).toHaveBeenCalledWith(liveEvents[0].id, 4)
      expect(listEvents).toHaveBeenCalledTimes(2)
    })
    expect(screen.getByRole('region', { name: 'Capacity summary' })).toHaveTextContent('21')
    resolveRefresh(updatedEvents)
    expect(await screen.findByRole('status')).toHaveTextContent(/availability updated/i)
  })

  it.each(['', '0', '1.5', '2147483648'])(
    'rejects invalid quantity "%s" without calling the add-seats API',
    async (invalidQuantity) => {
    const user = userEvent.setup()
    renderSeatExplorer()

    const quantity = await screen.findByRole('spinbutton', { name: 'Seats to add' })
    if (invalidQuantity) await user.type(quantity, invalidQuantity)
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a positive whole number of seats to add.')
    expect(addEventSeats).not.toHaveBeenCalled()
    },
  )

  it('shows permission errors without changing the displayed availability', async () => {
    const user = userEvent.setup()
    vi.mocked(addEventSeats).mockRejectedValue(new Error('You do not have permission to access this resource.'))
    renderSeatExplorer()

    const quantity = await screen.findByRole('spinbutton', { name: 'Seats to add' })
    await user.type(quantity, '2')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('You do not have permission to access this resource.')
    expect(screen.getByRole('region', { name: 'Capacity summary' })).toHaveTextContent('17')
    expect(listEvents).toHaveBeenCalledOnce()
  })

  it('shows network failures without changing the displayed availability', async () => {
    const user = userEvent.setup()
    vi.mocked(addEventSeats).mockRejectedValue(new Error('Cannot reach Eventra right now.'))
    renderSeatExplorer()

    const quantity = await screen.findByRole('spinbutton', { name: 'Seats to add' })
    await user.type(quantity, '2')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach Eventra right now.')
    expect(screen.getByRole('region', { name: 'Capacity summary' })).toHaveTextContent('17')
    expect(listEvents).toHaveBeenCalledOnce()
  })

  it('displays backend validation errors for an otherwise valid add request', async () => {
    const user = userEvent.setup()
    vi.mocked(addEventSeats).mockRejectedValue(new Error('Request validation failed.'))
    renderSeatExplorer()

    const quantity = await screen.findByRole('spinbutton', { name: 'Seats to add' })
    await user.type(quantity, '3')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Request validation failed.')
    expect(addEventSeats).toHaveBeenCalledWith(liveEvents[0].id, 3)
    expect(listEvents).toHaveBeenCalledOnce()
  })

  it('keeps API-confirmed availability visible if the follow-up refresh fails', async () => {
    const user = userEvent.setup()
    vi.mocked(listEvents)
      .mockResolvedValueOnce(liveEvents)
      .mockRejectedValueOnce(new Error('Refresh service unavailable.'))
    vi.mocked(addEventSeats).mockResolvedValue({
      id: liveEvents[0].id,
      available_seats: 21,
    })
    renderSeatExplorer()

    const quantity = await screen.findByRole('spinbutton', { name: 'Seats to add' })
    await user.type(quantity, '4')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Seats were added successfully; the API confirmed 21 available seats',
    )
    expect(screen.getByRole('region', { name: 'Capacity summary' })).toHaveTextContent('21')
    expect(listEvents).toHaveBeenCalledTimes(2)
  })

  it('allows admins to configure explicit row labels and seat numbers', async () => {
    const user = userEvent.setup()
    renderSeatExplorer()

    const layoutInput = await screen.findByRole('textbox', { name: 'Seat rows and numbers' })
    await user.type(layoutInput, 'A: 1, 2{enter}B: 1')
    await user.click(screen.getByRole('button', { name: 'Configure numbered seats' }))

    await waitFor(() => {
      expect(configureEventSeats).toHaveBeenCalledWith(liveEvents[0].id, [
        { row_label: 'A', seat_number: 1 },
        { row_label: 'A', seat_number: 2 },
        { row_label: 'B', seat_number: 1 },
      ])
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Seat layout saved. 1 seat is available.')
    expect(screen.getByText('Assigned seats')).toBeInTheDocument()
  })

  it('shows real seat states and removes only available seats', async () => {
    const assignedEvent = { ...liveEvents[0], booking_mode: 'assigned_seats' as const }
    vi.mocked(listEvents).mockResolvedValue([assignedEvent])
    vi.mocked(getEventSeatLayout)
      .mockResolvedValueOnce({ ...assignedLayout, event_id: assignedEvent.id })
      .mockResolvedValueOnce({
        ...assignedLayout,
        event_id: assignedEvent.id,
        seats: assignedLayout.seats.map((seat) => (
          seat.id === 'seat-a1' ? { ...seat, status: 'retired' as const } : seat
        )),
      })
    const user = userEvent.setup()
    renderSeatExplorer()

    expect(await screen.findByText('A1')).toBeInTheDocument()
    expect(screen.getByText('booked')).toBeInTheDocument()
    expect(screen.getByText('retired')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove seat A1' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Remove seat A2' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove seat A1' }))

    expect(removeEventSeat).toHaveBeenCalledWith(assignedEvent.id, 'seat-a1')
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Seat A1 was retired to preserve booking history.',
    )
  })

  it('prevents a layout edit from omitting a booked seat', async () => {
    const assignedEvent = { ...liveEvents[0], booking_mode: 'assigned_seats' as const }
    vi.mocked(listEvents).mockResolvedValue([assignedEvent])
    vi.mocked(getEventSeatLayout).mockResolvedValue({
      ...assignedLayout,
      event_id: assignedEvent.id,
    })
    const user = userEvent.setup()
    renderSeatExplorer()

    const layoutInput = await screen.findByRole('textbox', { name: 'Seat rows and numbers' })
    await user.clear(layoutInput)
    await user.type(layoutInput, 'A: 1')
    await user.click(screen.getByRole('button', { name: 'Save seat layout' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Booked seat A2 cannot be removed.')
    expect(configureEventSeats).not.toHaveBeenCalled()
  })
})
