import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import CustomerProfile from './CustomerProfile'
import { AuthProvider } from './auth/AuthContext'
import { getCurrentUser, type CurrentUser } from './api/auth'
import { listMyBookings, type Booking } from './api/bookings'
import { saveSession } from './api/session'

vi.mock('./api/auth', () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerCustomer: vi.fn(),
}))
vi.mock('./api/bookings', () => ({
  listMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
  createBooking: vi.fn(),
}))

const currentUser: CurrentUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Alex Morgan',
  email: 'alex@example.test',
  role: 'CUSTOMER',
  created_at: '2026-01-15T10:00:00Z',
}

const booking: Booking = {
  id: 'booking-1',
  user_id: currentUser.id,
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

const cancelledBooking: Booking = {
  ...booking,
  id: 'booking-2',
  event_id: 'event-2',
  event: {
    ...booking.event,
    id: 'event-2',
    event_code: 'EVT-002',
    name: 'Midnight Chamber',
  },
  status: 'cancelled',
}

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getCurrentUser).mockResolvedValue(currentUser)
  vi.mocked(listMyBookings).mockResolvedValue([])
})

function renderProfile() {
  saveSession({ accessToken: 'profile-test-token', role: 'CUSTOMER' })
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CustomerProfile />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('CustomerProfile', () => {
  it('shows the authenticated customer name, email, role, and shortened ID', async () => {
    renderProfile()

    expect(await screen.findByRole('heading', { name: currentUser.name })).toBeInTheDocument()
    expect(screen.getByText(currentUser.email)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Full Name' })).toHaveValue(currentUser.name)
    expect(screen.getByRole('textbox', { name: 'Full Name' })).toHaveAttribute('readonly')
    expect(screen.getByRole('textbox', { name: 'Email Address' })).toHaveValue(currentUser.email)
    expect(screen.getByRole('textbox', { name: 'Email Address' })).toHaveAttribute('readonly')
    expect(screen.getAllByText('Customer')).toHaveLength(2)
    expect(screen.getByText('550e8400…')).toBeInTheDocument()
    expect(screen.queryByText('No customer profile available')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Preview Profile Changes' })).not.toBeInTheDocument()
  })

  it('loads booking history from the authenticated bookings API', async () => {
    vi.mocked(listMyBookings).mockResolvedValue([booking, cancelledBooking])
    renderProfile()

    expect(await screen.findByText('Nocturne Symphony')).toBeInTheDocument()
    expect(screen.getAllByText('2 tickets · ₹170.00')).toHaveLength(2)
    expect(screen.getByText('confirmed')).toBeInTheDocument()
    expect(screen.getByText('Midnight Chamber')).toBeInTheDocument()
    expect(screen.getByText('cancelled')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Open My Bookings/ })).toHaveAttribute('href', '/my-bookings')
  })

  it('shows separate loading state for profile details', async () => {
    let resolveProfile: (user: CurrentUser) => void = () => undefined
    vi.mocked(getCurrentUser).mockImplementation(() => new Promise((resolve) => {
      resolveProfile = resolve
    }))
    renderProfile()

    expect(screen.getByRole('status', { name: 'Profile loading' })).toHaveTextContent('Loading profile details')
    resolveProfile(currentUser)
    expect(await screen.findByRole('heading', { name: currentUser.name })).toBeInTheDocument()
  })

  it('retries profile errors independently of booking history', async () => {
    vi.mocked(getCurrentUser)
      .mockRejectedValueOnce(new Error('Profile service unavailable.'))
      .mockResolvedValueOnce(currentUser)
    const user = userEvent.setup()
    renderProfile()

    expect(await screen.findByRole('alert', { name: 'Profile details error' })).toHaveTextContent('Profile service unavailable.')
    expect(await screen.findByText(/No bookings yet/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry profile' }))

    expect(await screen.findByRole('heading', { name: currentUser.name })).toBeInTheDocument()
    expect(getCurrentUser).toHaveBeenCalledTimes(2)
    expect(listMyBookings).toHaveBeenCalledOnce()
  })

  it('shows separate loading state for booking history', async () => {
    let resolveBookings: (result: Booking[]) => void = () => undefined
    vi.mocked(listMyBookings).mockImplementation(() => new Promise((resolve) => {
      resolveBookings = resolve
    }))
    renderProfile()

    expect(await screen.findByRole('heading', { name: currentUser.name })).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Booking history loading' })).toHaveTextContent('Loading booking history')
    resolveBookings([booking])
    expect(await screen.findByText('Nocturne Symphony')).toBeInTheDocument()
  })

  it('retries booking history errors independently of profile details', async () => {
    vi.mocked(listMyBookings)
      .mockRejectedValueOnce(new Error('Booking service unavailable.'))
      .mockResolvedValueOnce([booking])
    const user = userEvent.setup()
    renderProfile()

    expect(await screen.findByRole('alert', { name: 'Booking history error' })).toHaveTextContent('Booking service unavailable.')
    expect(await screen.findByRole('heading', { name: currentUser.name })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry bookings' }))

    expect(await screen.findByText('Nocturne Symphony')).toBeInTheDocument()
    expect(listMyBookings).toHaveBeenCalledTimes(2)
    expect(getCurrentUser).toHaveBeenCalledOnce()
  })

  it('shows profile editing as unavailable and keeps identity fields read-only', async () => {
    renderProfile()

    expect(await screen.findByText('Profile editing is coming soon.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Full Name' })).toHaveAttribute('readonly')
    expect(screen.getByRole('textbox', { name: 'Email Address' })).toHaveAttribute('readonly')
    expect(screen.queryByRole('button', { name: /Preview Profile Changes/ })).not.toBeInTheDocument()
  })

  it('shows account preferences as unavailable without editable controls', async () => {
    renderProfile()

    expect(await screen.findByText('Account preferences are not available yet.')).toBeInTheDocument()
    expect(screen.getByText('Coming Soon')).toBeInTheDocument()
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  })

  it('shows password management as unavailable without password inputs or preview controls', async () => {
    renderProfile()

    expect(await screen.findByText('Password management will be available in a future update.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('New Password')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Confirm Password')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Preview Password Change/ })).not.toBeInTheDocument()
  })
})
