import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import MyBookings from './MyBookings'
import { cancelBooking, listMyBookings, type Booking } from './api/bookings'

vi.mock('./api/bookings', () => ({
  cancelBooking: vi.fn(),
  listMyBookings: vi.fn(),
  createBooking: vi.fn(),
}))

const booking: Booking = {
  id: 'booking-1',
  user_id: 'customer-1',
  event_id: 'event-1',
  event: {
    id: 'event-1',
    event_code: 'EVT-001',
    name: 'Nocturne Symphony',
    event_datetime: '2027-05-21T19:30:00Z',
  },
  tickets: 2,
  total_price: '170.00',
  booked_at: '2026-03-01T10:00:00Z',
  status: 'confirmed',
}

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listMyBookings).mockResolvedValue([])
})

function renderBookings() {
  return render(
    <MemoryRouter>
      <MyBookings />
    </MemoryRouter>,
  )
}

describe('MyBookings', () => {
  it('loads the customer booking history from the API', async () => {
    vi.mocked(listMyBookings).mockResolvedValue([booking])
    renderBookings()

    expect(await screen.findByRole('heading', { name: 'Nocturne Symphony' })).toBeInTheDocument()
    expect(screen.getByText(/2 tickets · Booked/)).toBeInTheDocument()
    expect(screen.getByText('confirmed')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel Booking' })).toBeEnabled()
    expect(listMyBookings).toHaveBeenCalledOnce()
  })

  it('cancels the selected booking and refreshes the displayed history', async () => {
    vi.mocked(listMyBookings)
      .mockResolvedValueOnce([booking])
      .mockResolvedValueOnce([])
    vi.mocked(cancelBooking).mockResolvedValue({
      id: booking.id,
      status: 'cancelled',
      tickets_restored: 2,
      available_seats: 20,
    })
    const user = userEvent.setup()
    renderBookings()

    await user.click(await screen.findByRole('button', { name: 'Cancel Booking' }))

    expect(cancelBooking).toHaveBeenCalledWith(booking.id)
    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled. 2 tickets returned to availability.')
    expect(listMyBookings).toHaveBeenCalledTimes(2)
  })

  it('shows API errors when the booking list cannot be loaded', async () => {
    vi.mocked(listMyBookings).mockRejectedValue(new Error('Authentication required.'))
    renderBookings()

    expect(await screen.findByRole('alert')).toHaveTextContent('Authentication required.')
    expect(screen.queryByRole('button', { name: 'Cancel Booking' })).not.toBeInTheDocument()
  })

  it('does not offer cancellation for bookings of events that have started', async () => {
    vi.mocked(listMyBookings).mockResolvedValue([{
      ...booking,
      event: { ...booking.event, event_datetime: '2020-05-21T19:30:00Z' },
    }])
    const user = userEvent.setup()
    renderBookings()

    await user.click(screen.getByRole('tab', { name: /Past & Cancelled/ }))
    expect(await screen.findByRole('heading', { name: 'Nocturne Symphony' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel Booking' })).not.toBeInTheDocument()
  })
})
