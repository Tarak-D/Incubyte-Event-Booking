import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import MyBookings from './MyBookings'
import { cancelBooking, listMyBookings, type Booking } from './api/bookings'
import { AuthProvider } from './auth/AuthContext'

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
  seats: [],
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listMyBookings).mockResolvedValue([])
})

function renderBookings() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <MyBookings />
      </AuthProvider>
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
    expect(screen.getByText('Total paid at booking: ₹170.00')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel booking for Nocturne Symphony' })).toBeEnabled()
    expect(listMyBookings).toHaveBeenCalledOnce()
  })

  it('shows assigned seat labels when a booking contains them', async () => {
    vi.mocked(listMyBookings).mockResolvedValue([{
      ...booking,
      seats: [
        { seat_id: 'seat-a1', row_label: 'A', seat_number: 1 },
        { seat_id: 'seat-b3', row_label: 'B', seat_number: 3 },
      ],
    }])
    renderBookings()

    expect(await screen.findByText('Seats: A1, B3')).toBeInTheDocument()
  })

  it('cancels the selected booking and refreshes the displayed history', async () => {
    const confirmDialog = vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(listMyBookings)
      .mockResolvedValueOnce([booking])
      .mockResolvedValueOnce([{ ...booking, status: 'cancelled' }])
    vi.mocked(cancelBooking).mockResolvedValue({
      id: booking.id,
      status: 'cancelled',
      tickets_restored: 2,
      available_seats: 20,
    })
    const user = userEvent.setup()
    renderBookings()

    await user.click(await screen.findByRole('button', { name: 'Cancel booking for Nocturne Symphony' }))

    expect(confirmDialog).toHaveBeenCalledWith('Cancel your booking for "Nocturne Symphony"?')
    expect(cancelBooking).toHaveBeenCalledWith(booking.id)
    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled. 2 tickets returned to availability.')
    expect(listMyBookings).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('tab', { name: /Past & Cancelled/ }))
    expect(await screen.findByText('cancelled')).toBeInTheDocument()
  })

  it('keeps cancellation success visible when refreshing booking history fails', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(listMyBookings)
      .mockResolvedValueOnce([booking])
      .mockRejectedValueOnce(new Error('History service unavailable.'))
    vi.mocked(cancelBooking).mockResolvedValue({
      id: booking.id,
      status: 'cancelled',
      tickets_restored: 2,
      available_seats: 20,
    })
    const user = userEvent.setup()
    renderBookings()

    await user.click(await screen.findByRole('button', { name: 'Cancel booking for Nocturne Symphony' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled. 2 tickets returned to availability.')
    expect(screen.getByRole('alert')).toHaveTextContent('Booking history could not be refreshed.')
    expect(screen.getByRole('alert')).toHaveTextContent('History service unavailable.')
    expect(cancelBooking).toHaveBeenCalledOnce()
    expect(listMyBookings).toHaveBeenCalledTimes(2)
  })

  it('reports cancellation failure without refreshing or claiming success', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(listMyBookings).mockResolvedValue([booking])
    vi.mocked(cancelBooking).mockRejectedValue(new Error('Cancellation service unavailable.'))
    const user = userEvent.setup()
    renderBookings()

    await user.click(await screen.findByRole('button', { name: 'Cancel booking for Nocturne Symphony' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cancellation failed.')
    expect(screen.getByRole('alert')).toHaveTextContent('Cancellation service unavailable.')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('confirmed')).toBeInTheDocument()
    expect(cancelBooking).toHaveBeenCalledOnce()
    expect(listMyBookings).toHaveBeenCalledOnce()
  })

  it('does not send a cancellation when the confirmation is declined', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    vi.mocked(listMyBookings).mockResolvedValue([booking])
    const user = userEvent.setup()
    renderBookings()

    await user.click(await screen.findByRole('button', { name: 'Cancel booking for Nocturne Symphony' }))

    expect(cancelBooking).not.toHaveBeenCalled()
    expect(screen.getByText('confirmed')).toBeInTheDocument()
  })

  it('shows API errors when the booking list cannot be loaded', async () => {
    vi.mocked(listMyBookings).mockRejectedValue(new Error('Authentication required.'))
    renderBookings()

    expect(await screen.findByRole('alert')).toHaveTextContent('Authentication required.')
    expect(screen.queryByRole('button', { name: /Cancel booking for/ })).not.toBeInTheDocument()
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
    expect(screen.queryByRole('button', { name: /Cancel booking for/ })).not.toBeInTheDocument()
  })
})
