import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboard from './AdminDashboard'
import { listEvents, type ApiEvent } from './api/events'
import { AuthProvider } from './auth/AuthContext'

vi.mock('./api/events', () => ({
  listEvents: vi.fn(),
}))

const apiEvents: ApiEvent[] = [
  {
    id: 'event-1',
    event_code: 'EVT-001',
    name: 'Nocturne Symphony',
    venue: 'Barbican Hall',
    category: 'Music',
    event_datetime: '2027-05-21T19:30:00Z',
    ticket_price: '85.00',
    available_seats: 18,
    booking_mode: 'legacy_aggregate',
  },
  {
    id: 'event-2',
    event_code: 'EVT-002',
    name: 'Analog Light Pavilion',
    venue: 'Tate Modern',
    category: 'Arts',
    event_datetime: '2027-05-22T18:00:00Z',
    ticket_price: '70.00',
    available_seats: 12,
    booking_mode: 'legacy_aggregate',
  },
]

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listEvents).mockResolvedValue(apiEvents)
})

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminDashboard />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('AdminDashboard', () => {
  it('displays live event data and leaves unsupported aggregate metrics unavailable', async () => {
    renderDashboard()

    expect(await screen.findByText('Nocturne Symphony')).toBeInTheDocument()
    expect(screen.getByText('EVT-001 · Music')).toBeInTheDocument()
    expect(screen.getByText(/Barbican Hall/)).toBeInTheDocument()
    expect(screen.getByText(/18 seats available/)).toBeInTheDocument()
    expect(screen.getByText(/₹85\.00/)).toBeInTheDocument()
    expect(screen.getByText('Analog Light Pavilion')).toBeInTheDocument()
    expect(screen.getByText('Live Events')).toBeInTheDocument()
    expect(screen.getByText('Event Categories')).toBeInTheDocument()
    expect(screen.getByText('Total Bookings')).toBeInTheDocument()
    expect(screen.getByText('Seat Inventory')).toBeInTheDocument()
    expect(screen.getAllByText('Unavailable')).toHaveLength(2)
    expect(screen.getByText(/coordinates are not provided/i)).toBeInTheDocument()
    expect(screen.queryByText(/local sample|catalog preview/i)).not.toBeInTheDocument()
    expect(listEvents).toHaveBeenCalledOnce()
  })

  it('shows a loading state while the event request is pending', () => {
    vi.mocked(listEvents).mockReturnValue(new Promise<ApiEvent[]>(() => {}))
    renderDashboard()

    expect(screen.getByRole('status')).toHaveTextContent('Loading events from Eventra…')
    const telemetry = screen.getByRole('region', { name: 'City operations telemetry' })
    expect(within(telemetry).getAllByText('Loading…')).toHaveLength(2)
  })

  it('shows an API error instead of presenting the event feed as empty', async () => {
    vi.mocked(listEvents).mockRejectedValue(new Error('Event service unavailable.'))
    renderDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent('Event service unavailable.')
    expect(screen.queryByText('No upcoming events yet.')).not.toBeInTheDocument()
  })

  it('shows an empty state when the API returns no events', async () => {
    vi.mocked(listEvents).mockResolvedValue([])
    renderDashboard()

    expect(await screen.findByRole('heading', { name: 'No upcoming events yet.' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('The Eventra API returned no upcoming events.')).toBeInTheDocument()
  })

  it('links to event inventory and publishing routes', () => {
    renderDashboard()

    expect(screen.getByRole('link', { name: 'Manage Inventory' })).toHaveAttribute('href', '/admin/events')
    expect(within(screen.getByRole('banner')).getByRole('link', { name: /Publish Event/ })).toHaveAttribute(
      'href',
      '/admin/events/new',
    )
  })
})
