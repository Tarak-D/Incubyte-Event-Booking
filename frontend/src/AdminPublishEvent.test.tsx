import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AdminPublishEvent from './AdminPublishEvent'
import AdminEventManagement from './AdminEventManagement'
import { createEvent, listEvents, type ApiEvent, type EventWritePayload } from './api/events'
import { AuthProvider } from './auth/AuthContext'

vi.mock('./api/events', () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  getEvent: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
}))

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  const createdEvents: ApiEvent[] = []
  vi.mocked(listEvents).mockResolvedValue([])
  vi.mocked(createEvent).mockImplementation(async (payload: EventWritePayload) => {
    const created: ApiEvent = {
      id: 'created-event',
      ...payload,
      booking_mode: 'legacy_aggregate',
    }
    createdEvents.push(created)
    vi.mocked(listEvents).mockResolvedValue([...createdEvents])
    return created
  })
})

function renderPublishPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/events/new']}>
      <AuthProvider>
        <Routes>
          <Route path="/admin/events/new" element={<AdminPublishEvent />} />
          <Route path="/admin/events" element={<AdminEventManagement />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>, code = 'EVT-2027-301') {
  await user.type(screen.getByLabelText('Event Title *'), 'A New City Experience')
  await user.type(screen.getByLabelText('Unique Code *'), code)
  await user.selectOptions(screen.getByLabelText('Category *'), 'Arts')
  await user.type(screen.getByLabelText('Venue Name *'), 'Riverlight Hall')
  fireEvent.change(screen.getByLabelText('Event Date *'), { target: { value: '2027-01-15' } })
  fireEvent.change(screen.getByLabelText('Start Time (local) *'), { target: { value: '20:30' } })
  await user.type(screen.getByLabelText('Ticket Price (₹) *'), '42.50')
  await user.type(screen.getByLabelText('Available Seats *'), '120')
}

describe('AdminPublishEvent', () => {
  it('validates every backend-supported required field before creating an event', async () => {
    const user = userEvent.setup()
    renderPublishPage()

    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    for (const message of [
      'Enter an event title.',
      'Enter a unique event code.',
      'Select a category.',
      'Enter a venue name.',
      'Select an event date.',
      'Select an event start time.',
      'Enter a valid ticket price greater than zero.',
      'Enter a whole number of available seats from 0 to 2,147,483,647.',
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument()
    }

    expect(screen.getByRole('alert')).toHaveTextContent('correct the highlighted fields before creating the event')
    expect(createEvent).not.toHaveBeenCalled()
  })

  it('shows duplicate event-code conflicts returned by the backend', async () => {
    const user = userEvent.setup()
    vi.mocked(createEvent).mockRejectedValue(new Error('An event with this event code already exists.'))
    renderPublishPage()
    await fillValidForm(user, 'evt-2027-301')

    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with this event code already exists.')
    expect(createEvent).toHaveBeenCalledOnce()
  })

  it('rejects invalid prices and available-seat values', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)
    await user.clear(screen.getByLabelText('Ticket Price (₹) *'))
    await user.type(screen.getByLabelText('Ticket Price (₹) *'), '0')
    await user.clear(screen.getByLabelText('Available Seats *'))
    await user.type(screen.getByLabelText('Available Seats *'), '12.5')

    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    expect(screen.getByText('Enter a valid ticket price greater than zero.')).toBeInTheDocument()
    expect(screen.getByText('Enter a whole number of available seats from 0 to 2,147,483,647.')).toBeInTheDocument()

    const availableSeats = screen.getByRole('spinbutton', { name: /Available Seats/ })
    await user.clear(availableSeats)
    await user.type(availableSeats, '2147483648')
    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    expect(screen.getByText('Enter a whole number of available seats from 0 to 2,147,483,647.')).toBeInTheDocument()
    expect(createEvent).not.toHaveBeenCalled()
  })

  it('rejects invalid calendar dates and event times in the past', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)
    fireEvent.change(screen.getByLabelText('Event Date *'), { target: { value: '2027-02-30' } })

    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    expect(screen.getByText('Select an event date.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Event Date/), { target: { value: '2026-01-15' } })
    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    expect(screen.getByText('Choose a future event date and time.')).toBeInTheDocument()
    expect(createEvent).not.toHaveBeenCalled()
  })

  it('previews only fields supported and saved by the backend', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)

    const preview = within(screen.getByRole('complementary', { name: 'Event details preview' }))
    expect(preview.getByRole('heading', { name: 'A New City Experience' })).toBeInTheDocument()
    expect(preview.getByText('EVT-2027-301')).toBeInTheDocument()
    expect(preview.getByText('Riverlight Hall')).toBeInTheDocument()
    expect(preview.getByText('2027-01-15 · 20:30')).toBeInTheDocument()
    expect(preview.getByText('₹42.50')).toBeInTheDocument()
    expect(preview.getByText('120')).toBeInTheDocument()
    expect(screen.queryByLabelText('Editorial Photography *')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Editorial Description *')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Address / District *')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('End Time *')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save as Draft' })).not.toBeInTheDocument()
  })

  it('creates an event through the admin API and shows it in Event Inventory', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)

    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    expect(await screen.findByText('EVT-2027-301 was published to Eventra.')).toBeInTheDocument()
    expect(await within(screen.getByRole('table')).findByText('A New City Experience')).toBeInTheDocument()
    expect(createEvent).toHaveBeenCalledWith({
      event_code: 'EVT-2027-301',
      name: 'A New City Experience',
      venue: 'Riverlight Hall',
      category: 'Arts',
      event_datetime: expect.any(String),
      ticket_price: '42.50',
      available_seats: 120,
    })
    expect(vi.mocked(createEvent).mock.calls[0][0].event_datetime).toMatch(/Z$/)
  })

  it('allows the backend-supported zero available seats value', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)
    await user.clear(screen.getByLabelText('Available Seats *'))
    await user.type(screen.getByLabelText('Available Seats *'), '0')

    await user.click(screen.getByRole('button', { name: 'Create Event' }))

    expect(await screen.findByText('EVT-2027-301 was published to Eventra.')).toBeInTheDocument()
    expect(createEvent).toHaveBeenCalledWith(expect.objectContaining({ available_seats: 0 }))
  })
})
