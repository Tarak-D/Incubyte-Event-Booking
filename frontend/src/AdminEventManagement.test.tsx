import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminEventManagement from './AdminEventManagement'
import { deleteEvent, listEvents, updateEvent, type ApiEvent } from './api/events'
import { AuthProvider } from './auth/AuthContext'

vi.mock('./api/events', () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  getEvent: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
}))

const events: ApiEvent[] = [
  { id: 'event-1', event_code: 'EVT-001', name: 'Nocturne Symphony', venue: 'Barbican Hall', category: 'Music', event_datetime: '2027-05-21T19:30:00Z', ticket_price: '85.00', available_seats: 18, booking_mode: 'legacy_aggregate' },
  { id: 'event-2', event_code: 'EVT-002', name: 'Analog Light Pavilion', venue: 'Tate Modern', category: 'Arts', event_datetime: '2027-05-22T18:00:00Z', ticket_price: '70.00', available_seats: 12, booking_mode: 'legacy_aggregate' },
  { id: 'event-3', event_code: 'EVT-003', name: 'Systems & Cinema Forum', venue: 'BFI Southbank', category: 'Technology', event_datetime: '2027-05-23T09:30:00Z', ticket_price: '145.00', available_seats: 34, booking_mode: 'legacy_aggregate' },
  { id: 'event-4', event_code: 'EVT-004', name: 'Thames Midnight 10K', venue: 'Peninsula Pier', category: 'Sports', event_datetime: '2027-05-24T21:00:00Z', ticket_price: '35.00', available_seats: 84, booking_mode: 'legacy_aggregate' },
]

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listEvents).mockResolvedValue(events)
  vi.mocked(updateEvent).mockImplementation(async (_id, payload) => ({ ...events[0], ...payload }))
  vi.mocked(deleteEvent).mockResolvedValue()
})

function renderInventory() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminEventManagement />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('AdminEventManagement', () => {
  it('renders live API events and does not claim unavailable booking data', async () => {
    renderInventory()

    expect(await screen.findByRole('heading', { name: 'Event Inventory Studio' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /EVT-001.*Nocturne Symphony/ })).toBeInTheDocument()
    expect(screen.getAllByText('₹85.00').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Live availability').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Bookings / capacity unavailable').length).toBeGreaterThan(0)
    expect(listEvents).toHaveBeenCalledOnce()
  })

  it('filters API events by search and category', async () => {
    const user = userEvent.setup()
    renderInventory()
    await screen.findByRole('row', { name: /EVT-001/ })

    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'Systems')

    expect(screen.getByRole('row', { name: /Systems & Cinema Forum/ })).toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Nocturne Symphony/ })).not.toBeInTheDocument()

    await user.clear(screen.getByRole('searchbox', { name: 'Search events' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by category' }), 'Sports')
    expect(screen.getByRole('row', { name: /Thames Midnight 10K/ })).toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Nocturne Symphony/ })).not.toBeInTheDocument()
  })

  it('selects events with Enter and Space and announces the selected event', async () => {
    const user = userEvent.setup()
    renderInventory()
    const eventRow = await screen.findByRole('row', { name: /EVT-002/ })
    const eventSelect = within(eventRow).getByRole('button', { name: 'Select event Analog Light Pavilion' })
    expect(eventSelect.tabIndex).toBe(0)
    expect(eventSelect).toHaveAttribute('aria-pressed', 'false')
    eventSelect.focus()
    await user.keyboard('{Enter}')

    expect(eventSelect).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('complementary', { name: 'Selected catalog event' }))
      .toHaveTextContent('Analog Light Pavilion')

    const forumRow = screen.getByRole('row', { name: /EVT-003/ })
    const forumSelect = within(forumRow).getByRole('button', { name: 'Select event Systems & Cinema Forum' })
    forumSelect.focus()
    await user.keyboard(' ')
    expect(forumSelect).toHaveAttribute('aria-pressed', 'true')
    expect(eventSelect).toHaveAttribute('aria-pressed', 'false')
  })

  it('updates an event through the admin API and restores focus on close', async () => {
    const user = userEvent.setup()
    vi.mocked(updateEvent).mockResolvedValue({
      ...events[0],
      name: 'Updated Symphony',
      venue: 'New Barbican Hall',
      ticket_price: '95.00',
    })
    renderInventory()
    const row = await screen.findByRole('row', { name: /EVT-001/ })
    const editTrigger = within(row).getByRole('button', { name: 'Edit' })
    await user.click(editTrigger)

    const dialog = screen.getByRole('dialog', { name: 'Edit event details' })
    expect(within(dialog).getByRole('textbox', { name: 'Event title' })).toHaveFocus()
    await user.clear(within(dialog).getByRole('textbox', { name: 'Event title' }))
    await user.type(within(dialog).getByRole('textbox', { name: 'Event title' }), 'Updated Symphony')
    await user.clear(within(dialog).getByRole('textbox', { name: 'Venue' }))
    await user.type(within(dialog).getByRole('textbox', { name: 'Venue' }), 'New Barbican Hall')
    await user.clear(within(dialog).getByRole('spinbutton', { name: 'Ticket price' }))
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Ticket price' }), '95')
    await user.click(within(dialog).getByRole('button', { name: 'Save Changes' }))

    expect(updateEvent).toHaveBeenCalledWith(events[0].id, {
      event_code: events[0].event_code,
      name: 'Updated Symphony',
      venue: 'New Barbican Hall',
      category: events[0].category,
      event_datetime: events[0].event_datetime,
      ticket_price: '95',
      available_seats: events[0].available_seats,
    })
    expect(await screen.findByRole('status')).toHaveTextContent('EVT-001 was updated.')
    expect(editTrigger).toHaveFocus()
  })

  it('deletes an event through the API and handles booking-history conflicts', async () => {
    const user = userEvent.setup()
    vi.mocked(deleteEvent).mockRejectedValueOnce(new Error('Events with booking history cannot be deleted.'))
    renderInventory()
    const row = await screen.findByRole('row', { name: /EVT-001/ })
    await user.click(within(row).getByRole('button', { name: 'Delete' }))

    const dialog = screen.getByRole('dialog', { name: 'Delete event?' })
    expect(within(dialog).getByRole('button', { name: 'Keep Event' })).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Delete Event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Events with booking history cannot be deleted.')
    expect(screen.getByRole('dialog', { name: 'Delete event?' })).toBeInTheDocument()
    expect(deleteEvent).toHaveBeenCalledWith(events[0].id)
  })

  it('removes the event from the list only after the delete endpoint succeeds', async () => {
    const user = userEvent.setup()
    renderInventory()
    const row = await screen.findByRole('row', { name: /EVT-001/ })
    await user.click(within(row).getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Delete Event' }))

    expect(await screen.findByRole('status')).toHaveTextContent('EVT-001 was deleted.')
    expect(screen.queryByRole('row', { name: /EVT-001/ })).not.toBeInTheDocument()
  })

  it('shows a service error without fabricating an event list', async () => {
    vi.mocked(listEvents).mockRejectedValue(new Error('Cannot reach Eventra right now.'))
    renderInventory()

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach Eventra right now.')
    expect(screen.queryByRole('row', { name: /EVT-001/ })).not.toBeInTheDocument()
  })
})
