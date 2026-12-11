import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminPublishEvent from './AdminPublishEvent'
import { createEvent, type EventWritePayload } from './api/events'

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
  vi.mocked(createEvent).mockImplementation(async (payload: EventWritePayload) => ({
    id: 'created-event',
    ...payload,
  }))
})

function renderPublishPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/events/new']}>
      <AdminPublishEvent />
    </MemoryRouter>,
  )
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>, code = 'EVT-2027-301') {
  await user.type(screen.getByLabelText('Event Title *'), 'A New City Experience')
  await user.type(screen.getByLabelText('Unique Code *'), code)
  await user.selectOptions(screen.getByLabelText('Category *'), 'Arts')
  await user.selectOptions(screen.getByLabelText('Editorial Photography *'), '/assets/images/event_art_pavilion.jpg')
  await user.type(screen.getByLabelText('Editorial Description *'), 'A locally previewed arts experience.')
  await user.type(screen.getByLabelText('Venue Name *'), 'Riverlight Hall')
  await user.type(screen.getByLabelText('Address / District *'), 'Southbank')
  fireEvent.change(screen.getByLabelText('Event Date *'), { target: { value: '2027-01-15' } })
  fireEvent.change(screen.getByLabelText('Start Time *'), { target: { value: '20:30' } })
  fireEvent.change(screen.getByLabelText('End Time *'), { target: { value: '22:00' } })
  await user.type(screen.getByLabelText('Ticket Price ($) *'), '42.50')
  await user.type(screen.getByLabelText('Total Seat Capacity *'), '120')
}

describe('AdminPublishEvent', () => {
  it('validates every required field before showing a publish preview', async () => {
    const user = userEvent.setup()
    renderPublishPage()

    await user.click(screen.getByRole('button', { name: 'Publish to City Atlas' }))

    for (const message of [
      'Enter an event title.',
      'Enter a unique event code.',
      'Select a category.',
      'Select editorial photography.',
      'Enter an editorial description.',
      'Enter a venue name.',
      'Enter an address or district.',
      'Select an event date.',
      'Select a start time.',
      'Select an end time.',
      'Enter a valid ticket price greater than zero.',
      'Enter a positive whole-number seat capacity.',
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument()
    }

    expect(screen.getByRole('alert')).toHaveTextContent('correct the highlighted fields')
  })

  it('shows duplicate event-code conflicts returned by the backend', async () => {
    const user = userEvent.setup()
    vi.mocked(createEvent).mockRejectedValue(new Error('An event with this event code already exists.'))
    renderPublishPage()
    await fillValidForm(user, 'evt-2027-301')

    await user.click(screen.getByRole('button', { name: 'Publish to City Atlas' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with this event code already exists.')
    expect(createEvent).toHaveBeenCalledOnce()
  }, 10000)

  it('rejects non-positive prices and fractional seat capacity', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)
    await user.clear(screen.getByLabelText('Ticket Price ($) *'))
    await user.type(screen.getByLabelText('Ticket Price ($) *'), '0')
    await user.clear(screen.getByLabelText('Total Seat Capacity *'))
    await user.type(screen.getByLabelText('Total Seat Capacity *'), '12.5')

    await user.click(screen.getByRole('button', { name: 'Publish to City Atlas' }))

    expect(screen.getByText('Enter a valid ticket price greater than zero.')).toBeInTheDocument()
    expect(screen.getByText('Enter a positive whole-number seat capacity.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/Total Seat Capacity/))
    await user.type(screen.getByLabelText(/Total Seat Capacity/), '0')
    await user.click(screen.getByRole('button', { name: 'Publish to City Atlas' }))

    expect(screen.getByText('Enter a positive whole-number seat capacity.')).toBeInTheDocument()
  }, 10000)

  it('rejects an invalid date and an end time that is not after the start time', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)
    fireEvent.change(screen.getByLabelText('Event Date *'), { target: { value: '2027-02-30' } })
    fireEvent.change(screen.getByLabelText('End Time *'), { target: { value: '20:30' } })

    await user.click(screen.getByRole('button', { name: 'Publish to City Atlas' }))

    expect(screen.getByText('Select an event date.')).toBeInTheDocument()
    expect(screen.getByText('End time must be after the start time.')).toBeInTheDocument()
  }, 10000)

  it('keeps preview text synchronized with form input', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)

    const preview = within(screen.getByRole('complementary', { name: 'Local event preview' }))
    expect(preview.getByRole('heading', { name: 'A New City Experience' })).toBeInTheDocument()
    expect(preview.getByText('EVT-2027-301')).toBeInTheDocument()
    expect(preview.getByText('Riverlight Hall · Southbank')).toBeInTheDocument()
    expect(preview.getByText('A locally previewed arts experience.')).toBeInTheDocument()
    expect(preview.getByText('2027-01-15 · 20:30–22:00')).toBeInTheDocument()
    expect(preview.getByText('$42.50')).toBeInTheDocument()
    expect(preview.getByText('120 SEATS')).toBeInTheDocument()
  }, 10000)

  it('updates the preview image when local photography is selected', async () => {
    const user = userEvent.setup()
    renderPublishPage()

    await user.selectOptions(
      screen.getByLabelText('Editorial Photography *'),
      '/assets/images/event_art_pavilion.jpg',
    )

    expect(screen.getByRole('img', { name: 'Analog Light Pavilion selected for the event preview' }))
      .toHaveAttribute('src', '/assets/images/event_art_pavilion.jpg')
  })

  it('publishes the supported event fields through the admin API', async () => {
    const user = userEvent.setup()
    renderPublishPage()
    await fillValidForm(user)

    await user.click(screen.getByRole('button', { name: 'Publish to City Atlas' }))

    expect(await screen.findByRole('status')).toHaveTextContent('EVT-2027-301 was published to Eventra.')
    expect(createEvent).toHaveBeenCalledWith(expect.objectContaining({
      event_code: 'EVT-2027-301',
      name: 'A New City Experience',
      venue: 'Riverlight Hall',
      category: 'Arts',
      ticket_price: '42.50',
      available_seats: 120,
    }))
    expect(vi.mocked(createEvent).mock.calls[0][0].event_datetime).toMatch(/Z$/)
  }, 10000)

  it('makes the draft action explicitly non-persistent', async () => {
    const user = userEvent.setup()
    renderPublishPage()

    await user.click(screen.getByRole('button', { name: 'Save as Draft' }))

    expect(screen.getByRole('status')).toHaveTextContent('No draft or event has been saved')
    expect(screen.queryByText('Please correct the highlighted fields')).not.toBeInTheDocument()
  })
})
