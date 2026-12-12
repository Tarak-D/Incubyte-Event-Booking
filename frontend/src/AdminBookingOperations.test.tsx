import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminBookingOperations from './AdminBookingOperations'
import { listAdminBookings, type AdminBooking, type AdminBookingsPage } from './api/adminBookings'
import { formatBookingDate } from './utils/date'
import { AuthProvider } from './auth/AuthContext'

vi.mock('./api/adminBookings', () => ({
  listAdminBookings: vi.fn(),
}))

const booking: AdminBooking = {
  id: '90b8a2e8-87c4-48b3-aed1-44b96e5c0123',
  customer_name: 'Mira Patel',
  customer_email: 'mira.patel@example.com',
  event_id: 'fc714130-d2ba-4aae-b580-45fabc876123',
  event_code: 'EVT-2027-041',
  event_name: 'Nocturne Symphony',
  tickets: 2,
  total_price: '1234.50',
  booked_at: '2026-12-10T12:30:00Z',
  status: 'confirmed',
}

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listAdminBookings).mockResolvedValue({
    items: [booking],
    total: 1,
    limit: 25,
    offset: 0,
  })
})

describe('formatBookingDate', () => {
  it('formats UTC timestamps in Indian Standard Time', () => {
    expect(formatBookingDate('2026-12-12T13:00:00Z')).toBe('12 Dec 2026, 06:30 PM')
  })

  it.each([null, undefined, '', 'not-a-date'])('returns a safe fallback for invalid or missing values: %s', (value) => {
    expect(formatBookingDate(value)).toBe('Unavailable')
  })
})

function renderBookingOperations() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminBookingOperations />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('AdminBookingOperations', () => {
  it('shows a loading state while the booking request is pending', () => {
    vi.mocked(listAdminBookings).mockReturnValue(new Promise<AdminBookingsPage>(() => {}))
    renderBookingOperations()

    expect(screen.getByRole('status')).toHaveTextContent('Loading booking records')
  })

  it('displays customer and event details from the API response', async () => {
    renderBookingOperations()

    expect(await screen.findByText(booking.id)).toBeInTheDocument()
    expect(screen.getByText('Mira Patel')).toBeInTheDocument()
    expect(screen.getByText('mira.patel@example.com')).toBeInTheDocument()
    expect(screen.getByText('Nocturne Symphony')).toBeInTheDocument()
    expect(screen.getByText('EVT-2027-041')).toBeInTheDocument()
    expect(screen.getByText('fc714130-d2ba-4aae-b580-45fabc876123')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('10 Dec 2026, 06:00 PM')).toBeInTheDocument()
    expect(screen.getByText('₹1,234.50')).toBeInTheDocument()
    expect(screen.getByText('Confirmed', { selector: '.admin-booking-status' })).toBeInTheDocument()
    expect(screen.getByText('Not recorded')).toBeInTheDocument()
    expect(screen.queryByText(/Claire Vance|Marcus Reid|Elena Rostova|EV-2026-/)).not.toBeInTheDocument()
    expect(listAdminBookings).toHaveBeenCalledWith({ limit: 25, offset: 0 })
  })

  it('displays cancelled status from the API without inventing a cancellation date', async () => {
    vi.mocked(listAdminBookings).mockResolvedValue({
      items: [{ ...booking, status: 'cancelled' }],
      total: 1,
      limit: 25,
      offset: 0,
    })
    renderBookingOperations()

    expect(await screen.findByText('Cancelled', { selector: '.admin-booking-status' })).toBeInTheDocument()
    expect(screen.getByText('Not recorded')).toBeInTheDocument()
    expect(screen.queryByText('Confirmed', { selector: '.admin-booking-status' })).not.toBeInTheDocument()
  })

  it('sends search and status filters to the admin bookings API', async () => {
    const user = userEvent.setup()
    renderBookingOperations()

    const search = screen.getByRole('searchbox', { name: 'Search bookings' })
    await user.type(search, 'mira.patel@example.com')
    await waitFor(() => {
      expect(listAdminBookings).toHaveBeenLastCalledWith({
        limit: 25,
        offset: 0,
        search: 'mira.patel@example.com',
      })
    })

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by booking status' }), 'cancelled')
    await waitFor(() => {
      expect(listAdminBookings).toHaveBeenLastCalledWith({
        limit: 25,
        offset: 0,
        search: 'mira.patel@example.com',
        status: 'cancelled',
      })
    })
  })

  it('moves through paginated booking results', async () => {
    const user = userEvent.setup()
    vi.mocked(listAdminBookings).mockResolvedValue({
      items: [booking],
      total: 50,
      limit: 25,
      offset: 0,
    })
    renderBookingOperations()

    await user.click(await screen.findByRole('button', { name: 'Next' }))

    await waitFor(() => {
      expect(listAdminBookings).toHaveBeenLastCalledWith({ limit: 25, offset: 25 })
    })
  })

  it('shows an honest empty state when the API returns no bookings', async () => {
    vi.mocked(listAdminBookings).mockResolvedValue({
      items: [],
      total: 0,
      limit: 25,
      offset: 0,
    })
    renderBookingOperations()

    expect(await screen.findByRole('heading', { name: 'No booking records found' })).toBeInTheDocument()
    expect(screen.getByText(/The Eventra API returned no booking records/)).toBeInTheDocument()
  })

  it('shows API errors and retries the request', async () => {
    const user = userEvent.setup()
    vi.mocked(listAdminBookings)
      .mockRejectedValueOnce(new Error('Booking service unavailable.'))
      .mockResolvedValueOnce({
        items: [booking],
        total: 1,
        limit: 25,
        offset: 0,
      })
    renderBookingOperations()

    expect(await screen.findByRole('alert')).toHaveTextContent('Booking service unavailable.')
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(booking.id)).toBeInTheDocument()
    expect(listAdminBookings).toHaveBeenCalledTimes(2)
  })

  it('keeps unsupported administrator cancellation clearly disabled', async () => {
    const user = userEvent.setup()
    renderBookingOperations()

    const cancelAction = await screen.findByRole('button', { name: /Cancellation unavailable for booking/ })
    expect(cancelAction).toBeDisabled()

    await user.click(cancelAction)

    expect(screen.getByText('Confirmed', { selector: '.admin-booking-status' })).toBeInTheDocument()
    expect(listAdminBookings).toHaveBeenCalledOnce()
  })
})
