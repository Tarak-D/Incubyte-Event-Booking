import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth/AuthContext'
import { listEvents, searchEvents, type ApiEvent } from './api/events'

vi.mock('./api/events', () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  getEvent: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
}))

const events: ApiEvent[] = [
  { id: '1', event_code: 'EVT-001', name: 'Analog Light Pavilion', venue: 'Tate Modern Turbine', category: 'arts', event_datetime: '2027-05-21T19:30:00Z', ticket_price: '35.00', available_seats: 18, booking_mode: 'legacy_aggregate' },
  { id: '2', event_code: 'EVT-002', name: 'Systems & Cinema Forum', venue: 'Barbican Centre', category: 'conference', event_datetime: '2027-05-22T18:00:00Z', ticket_price: '80.00', available_seats: 45, booking_mode: 'legacy_aggregate' },
  { id: '3', event_code: 'EVT-003', name: 'Velvet Room Vinyl Session', venue: 'The Velvet Room', category: 'music', event_datetime: '2027-05-23T21:00:00Z', ticket_price: '45.00', available_seats: 25, booking_mode: 'legacy_aggregate' },
  { id: '4', event_code: 'EVT-004', name: 'Nocturne Symphony', venue: 'Royal Festival Hall', category: 'music', event_datetime: '2027-05-24T19:00:00Z', ticket_price: '85.00', available_seats: 60, booking_mode: 'legacy_aggregate' },
  { id: '5', event_code: 'EVT-005', name: 'Nightjar Run', venue: 'City Track', category: 'sports', event_datetime: '2027-05-25T08:00:00Z', ticket_price: '20.00', available_seats: 90, booking_mode: 'legacy_aggregate' },
]

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listEvents).mockResolvedValue(events)
  vi.mocked(searchEvents).mockImplementation(async (filters) => events.filter((event) => (
    (!filters.name || event.name.toLowerCase().includes(filters.name.toLowerCase())) &&
    (!filters.venue || event.venue.toLowerCase().includes(filters.venue.toLowerCase())) &&
    (!filters.category || event.category.toLowerCase().includes(filters.category.toLowerCase()))
  )))
})

function renderHomepage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Discovery homepage', () => {
  it('renders discovery sections and events from the API', async () => {
    renderHomepage()

    expect(screen.getByRole('heading', { name: 'DISCOVER' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'THE CULTURE INDEX' })).toBeInTheDocument()
    expect(await screen.findByText('(5 EVENTS)')).toBeInTheDocument()
    expect(screen.getAllByText('₹35.00').length).toBeGreaterThan(0)
    expect(screen.getByRole('img', { name: /Aerial night view of illuminated city boulevards/i })).toBeInTheDocument()
    expect((await screen.findAllByRole('heading', { name: 'Analog Light Pavilion' })).length).toBeGreaterThan(1)
  })

  it('keeps map selection and selected-event preview in sync', async () => {
    const user = userEvent.setup()
    renderHomepage()

    await user.click(await screen.findByRole('button', { name: 'Select event Systems & Cinema Forum' }))

    const preview = screen.getByRole('article', { name: 'Selected event preview' })
    expect(within(preview).getByRole('heading', { name: 'Systems & Cinema Forum' })).toBeInTheDocument()
    expect(within(preview).getByRole('link', { name: 'Explore Event' })).toHaveAttribute('href', '/events/2')
  })

  it('filters the event cards by category and server-submitted search', async () => {
    const user = userEvent.setup()
    renderHomepage()

    await user.click(await screen.findByRole('tab', { name: /Music/ }))
    expect(screen.getByText('(2 EVENTS)')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Velvet Room Vinyl Session' })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /All Events/ }))
    await user.type(screen.getByRole('searchbox', { name: 'Search events, venues, categories' }), 'nightjar')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('(1 EVENT)')).toBeInTheDocument()
    expect((await screen.findAllByRole('heading', { name: 'Nightjar Run' })).length).toBeGreaterThan(1)
    expect(searchEvents).toHaveBeenNthCalledWith(1, { name: 'nightjar' })
    expect(searchEvents).toHaveBeenNthCalledWith(2, { venue: 'nightjar' })
    expect(searchEvents).toHaveBeenNthCalledWith(3, { category: 'nightjar' })

    const searchBox = screen.getByRole('searchbox', { name: 'Search events, venues, categories' })
    await user.clear(searchBox)
    await user.type(searchBox, 'nothing-matches-this-query')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('No events match those filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(await screen.findByText('(5 EVENTS)')).toBeInTheDocument()
    expect(searchBox).toHaveValue('')
    expect(listEvents).toHaveBeenCalledTimes(2)

    await user.type(screen.getByRole('searchbox', { name: 'Search events, venues, categories' }), 'Tate Modern')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('(1 EVENT)')).toBeInTheDocument()
    expect((await screen.findAllByRole('heading', { name: 'Analog Light Pavilion' })).length).toBeGreaterThan(1)
  })

  it('shows loading and API error states with retry', async () => {
    vi.mocked(listEvents).mockRejectedValueOnce(new Error('Network unavailable'))
    renderHomepage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Events could not be loaded.')
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('clamps map zoom and resets it to the original view', async () => {
    const user = userEvent.setup()
    renderHomepage()

    const zoomReadout = screen.getByRole('status', { name: 'Map zoom' })
    const zoomIn = screen.getByRole('button', { name: 'Zoom in map' })

    for (let click = 0; click < 5; click += 1) {
      await user.click(zoomIn)
    }

    expect(zoomReadout).toHaveTextContent('140%')
    await user.click(screen.getByRole('button', { name: 'Reset map view' }))
    expect(zoomReadout).toHaveTextContent('100%')
  })
})
