import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AppRouter from './AppRouter'
import { AuthProvider } from './auth/AuthContext'
import { saveSession } from './api/session'
import { getCurrentUser, loginUser, type CurrentUser } from './api/auth'
import { listEvents, getEvent, getEventSeatLayout, searchEvents, type ApiEvent } from './api/events'
import { listMyBookings, cancelBooking } from './api/bookings'
import { listAdminBookings } from './api/adminBookings'
import { sessionExpiredEvent } from './api/session'

vi.mock('./api/auth', () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerCustomer: vi.fn(),
}))
vi.mock('./api/events', () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  getEvent: vi.fn(),
  getEventSeatLayout: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
}))
vi.mock('./api/bookings', () => ({
  createBooking: vi.fn(),
  listMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}))
vi.mock('./api/adminBookings', () => ({
  listAdminBookings: vi.fn(),
}))

const events: ApiEvent[] = [
  { id: '1', event_code: 'EVT-001', name: 'Analog Light Pavilion', venue: 'Tate Modern Turbine', category: 'arts', event_datetime: '2027-05-21T19:30:00Z', ticket_price: '35.00', available_seats: 18, booking_mode: 'legacy_aggregate' },
  { id: '2', event_code: 'EVT-002', name: 'Systems & Cinema Forum', venue: 'Barbican Centre', category: 'conference', event_datetime: '2027-05-22T18:00:00Z', ticket_price: '80.00', available_seats: 45, booking_mode: 'legacy_aggregate' },
]

const currentUser: CurrentUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Alex Morgan',
  email: 'alex@example.test',
  role: 'CUSTOMER',
  created_at: '2026-01-15T10:00:00Z',
}

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getCurrentUser).mockResolvedValue(currentUser)
  vi.mocked(loginUser).mockReset()
  vi.mocked(listEvents).mockResolvedValue(events)
  vi.mocked(searchEvents).mockResolvedValue(events)
  vi.mocked(getEventSeatLayout).mockImplementation(async (eventId) => ({
    event_id: eventId,
    booking_mode: 'legacy_aggregate',
    seats: [],
  }))
  vi.mocked(getEvent).mockImplementation(async (id) => {
    const event = events.find((item) => item.id === id)
    if (!event) throw new Error('Event not found.')
    return event
  })
  vi.mocked(listMyBookings).mockResolvedValue([])
  vi.mocked(cancelBooking).mockResolvedValue({
    id: 'booking-1',
    status: 'cancelled',
    tickets_restored: 1,
    available_seats: 1,
  })
  vi.mocked(listAdminBookings).mockResolvedValue({
    items: [],
    total: 0,
    limit: 25,
    offset: 0,
  })
})

function renderAt(path: string, role?: 'CUSTOMER' | 'ADMIN') {
  if (role) saveSession({ accessToken: 'test-token', role })
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('App routes', () => {
  it('keeps the discovery homepage at the root path', () => {
    renderAt('/')

    expect(screen.getByRole('heading', { name: 'DISCOVER' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/sign-in')
  })

  it('shows Account on the homepage when a customer session is restored', () => {
    saveSession({ accessToken: 'test-session-token', role: 'CUSTOMER' })
    renderAt('/')

    const accountButton = screen.getByRole('button', { name: 'Account' })
    expect(accountButton).toHaveAttribute('aria-haspopup', 'menu')
    expect(accountButton).toHaveAttribute('aria-expanded', 'false')
    expect(accountButton).toHaveClass('customer-account-button')
    expect(accountButton.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
  })

  it('shows the Account menu button immediately after successful login', async () => {
    vi.mocked(loginUser).mockResolvedValue({
      access_token: 'test-session-token',
      token_type: 'bearer',
      role: 'CUSTOMER',
    })
    const user = userEvent.setup()
    renderAt('/sign-in')

    await user.type(screen.getByLabelText('Email Address'), 'visitor@example.test')
    await user.type(screen.getByLabelText('Password'), 'test-password')
    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(await screen.findByRole('button', { name: 'Account' })).toHaveAttribute('aria-haspopup', 'menu')
    expect(screen.queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
  })

  it('restores customer navigation after a fresh provider mount', () => {
    const firstRender = renderAt('/')
    expect(screen.getByRole('link', { name: 'Sign In' })).toBeInTheDocument()
    firstRender.unmount()

    saveSession({ accessToken: 'test-session-token', role: 'CUSTOMER' })
    renderAt('/')

    expect(screen.getByRole('button', { name: 'Account' })).toHaveAttribute('aria-haspopup', 'menu')
  })

  it('opens the matching event detail route from an API-backed card', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(await screen.findAllByRole('link', { name: 'View Event' }).then((links) => links[0]))

    expect(await screen.findByRole('heading', { name: 'Analog Light Pavilion' })).toBeInTheDocument()
  })

  it('opens the selected event from the City Atlas preview', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(await screen.findByRole('button', { name: 'Select event Systems & Cinema Forum' }))
    const preview = screen.getByRole('article', { name: 'Selected event preview' })
    await user.click(within(preview).getByRole('link', { name: 'Explore Event' }))

    expect(await screen.findByRole('heading', { name: 'Systems & Cinema Forum' })).toBeInTheDocument()
  })

  it('opens the customer login and registration routes', () => {
    const { unmount } = renderAt('/sign-in')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    unmount()

    renderAt('/register')
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
  })

  it('redirects unauthenticated customers from protected bookings to sign in', () => {
    renderAt('/my-bookings')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('clears an expired session and returns the user to sign in', async () => {
    renderAt('/my-bookings', 'CUSTOMER')

    act(() => window.dispatchEvent(new Event(sessionExpiredEvent)))

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('Your session expired.')
    expect(window.sessionStorage.getItem('eventra.auth.session')).toBeNull()
  })

  it('renders the authenticated customer booking route', async () => {
    renderAt('/my-bookings', 'CUSTOMER')

    expect(screen.getByRole('heading', { name: 'My Bookings' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Account' })).toHaveAttribute('aria-haspopup', 'menu')
    expect(await screen.findByRole('heading', { name: 'No bookings yet' })).toBeInTheDocument()
  })

  it('opens Profile from the authenticated Event Detail Account menu', async () => {
    const user = userEvent.setup()
    renderAt('/events/1', 'CUSTOMER')

    expect(await screen.findByRole('heading', { name: 'Analog Light Pavilion' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Account' }))
    await user.click(await screen.findByRole('menuitem', { name: 'My Profile' }))

    expect(await screen.findByRole('heading', { name: 'Customer Profile' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Welcome back' })).not.toBeInTheDocument()
  })

  it('shows an error when the profile API rejects an unauthenticated request', async () => {
    vi.mocked(getCurrentUser).mockRejectedValueOnce(new Error('A valid bearer token is required.'))
    renderAt('/profile')

    expect(screen.getByRole('heading', { name: 'Customer Profile' })).toBeInTheDocument()
    expect(await screen.findByRole('alert', { name: 'Profile details error' })).toHaveTextContent('A valid bearer token is required.')
  })

  it('redirects customers away from the admin area', () => {
    renderAt('/admin', 'CUSTOMER')
    expect(screen.getByRole('heading', { name: 'DISCOVER' })).toBeInTheDocument()
  })

  it('opens the City Operations admin route for an administrator', () => {
    renderAt('/admin', 'ADMIN')
    expect(screen.getByRole('heading', { name: 'City Operations' })).toBeInTheDocument()
  })

  it.each([
    '/admin',
    '/admin/events',
    '/admin/events/new',
    '/admin/bookings',
    '/admin/seats',
    '/admin/settings',
  ])('shows the authenticated admin menu from %s', async (path) => {
    const user = userEvent.setup()
    vi.mocked(getCurrentUser).mockResolvedValue({ ...currentUser, role: 'ADMIN' })
    renderAt(path, 'ADMIN')

    await user.click(screen.getByRole('button', { name: 'Account' }))
    const menu = await screen.findByRole('menu', { name: 'Account menu' })
    expect(await within(menu).findByText('Alex Morgan')).toBeInTheDocument()
    expect(within(menu).getByText('alex@example.test')).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Admin Profile / Settings' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'City Operations' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Logout' })).toBeInTheDocument()
  })

  it('logs an administrator out from the workspace and redirects to sign in', async () => {
    const user = userEvent.setup()
    vi.mocked(getCurrentUser).mockResolvedValue({ ...currentUser, role: 'ADMIN' })
    renderAt('/admin/events', 'ADMIN')

    await user.click(screen.getByRole('button', { name: 'Account' }))
    const menu = await screen.findByRole('menu', { name: 'Account menu' })
    await user.click(within(menu).getByRole('menuitem', { name: 'Logout' }))

    expect(window.sessionStorage.getItem('eventra.auth.session')).toBeNull()
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('opens the Event Inventory admin route', () => {
    renderAt('/admin/events', 'ADMIN')

    expect(screen.getByRole('heading', { name: 'Event Inventory Studio' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('opens Booking Operations with its navigation item active', async () => {
    renderAt('/admin/bookings', 'ADMIN')

    expect(screen.getByRole('heading', { name: 'Booking Operations' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Booking Operations' })).toHaveAttribute('aria-current', 'page')
    expect(await screen.findByRole('heading', { name: 'No booking records found' })).toBeInTheDocument()
  })

  it('opens Seat Explorer with live events and its navigation item active', async () => {
    renderAt('/admin/seats', 'ADMIN')

    expect(screen.getByRole('heading', { name: 'Seat Management' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Seat Explorer' })).toHaveAttribute('aria-current', 'page')
    expect(await screen.findByRole('option', { name: /Analog Light Pavilion/ })).toBeInTheDocument()
  })

  it('opens Profile & Settings with the authenticated administrator identity', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ ...currentUser, role: 'ADMIN' })
    renderAt('/admin/settings', 'ADMIN')

    expect(screen.getByRole('heading', { name: 'Profile & Studio Settings' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Profile / Settings' })).toHaveAttribute('aria-current', 'page')
    expect(await screen.findByText('Alex Morgan')).toBeInTheDocument()
    expect(screen.getByText('ADMIN', { selector: '.admin-profile-value' })).toBeInTheDocument()
  })

  it('navigates to Booking Operations from the mobile admin menu', async () => {
    const user = userEvent.setup()
    renderAt('/admin', 'ADMIN')

    await user.click(screen.getByRole('button', { name: 'Open admin menu' }))
    const mobileNavigation = screen.getByRole('navigation', { name: 'Mobile City Pulse navigation' })
    await user.click(within(mobileNavigation).getByRole('link', { name: 'Booking Operations' }))

    expect(screen.getByRole('heading', { name: 'Booking Operations' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Mobile City Pulse navigation' })).not.toBeInTheDocument()
  })

  it('navigates to Seat Explorer from the mobile admin menu', async () => {
    const user = userEvent.setup()
    renderAt('/admin', 'ADMIN')

    await user.click(screen.getByRole('button', { name: 'Open admin menu' }))
    const mobileNavigation = screen.getByRole('navigation', { name: 'Mobile City Pulse navigation' })
    await user.click(within(mobileNavigation).getByRole('link', { name: 'Seat Explorer' }))

    expect(screen.getByRole('heading', { name: 'Seat Management' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Mobile City Pulse navigation' })).not.toBeInTheDocument()
  })

  it('navigates to Profile & Settings from the mobile admin menu', async () => {
    const user = userEvent.setup()
    renderAt('/admin', 'ADMIN')

    await user.click(screen.getByRole('button', { name: 'Open admin menu' }))
    const mobileNavigation = screen.getByRole('navigation', { name: 'Mobile City Pulse navigation' })
    await user.click(within(mobileNavigation).getByRole('link', { name: 'Profile / Settings' }))

    expect(screen.getByRole('heading', { name: 'Profile & Studio Settings' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Mobile City Pulse navigation' })).not.toBeInTheDocument()
  })

  it('navigates from inventory to publish workspace and back', async () => {
    const user = userEvent.setup()
    renderAt('/admin/events', 'ADMIN')

    await user.click(screen.getAllByRole('link', { name: 'Publish Event' })[0])

    expect(screen.getByRole('heading', { name: 'Publishing Workspace' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: '← Inventory' }))

    expect(screen.getByRole('heading', { name: 'Event Inventory Studio' })).toBeInTheDocument()
  })
})
