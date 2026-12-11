import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import EventDetail from './EventDetail'

afterEach(cleanup)

function renderEvent(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/events/:eventId" element={<EventDetail />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Event detail and demo booking', () => {
  it('renders the Stitch Nocturne details and clearly labels demo booking', () => {
    renderEvent('/events/1')

    expect(screen.getByRole('heading', { name: 'Nocturne Symphony: Glass & Brass' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'About the experience' })).toBeInTheDocument()
    expect(screen.getByText('Silk Street, London EC2Y 8DS')).toBeInTheDocument()
    expect(screen.getByText('18 SEATS LEFT')).toBeInTheDocument()
    expect(screen.getByText('FRONTEND DEMO · NO REAL BOOKING IS CREATED OR SAVED.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View on Atlas/ })).toHaveAttribute('href', '/#atlas')
  })

  it('updates totals and rejects non-whole or unavailable quantities', async () => {
    const user = userEvent.setup()
    renderEvent('/events/1')

    const quantity = screen.getByRole('spinbutton', { name: 'Ticket quantity' })
    await user.click(screen.getByRole('button', { name: 'Increase ticket quantity' }))

    expect(quantity).toHaveValue(3)
    expect(screen.getByRole('button', { name: 'Book Tickets · $255.00' })).toBeEnabled()

    await user.clear(quantity)
    await user.type(quantity, '19')
    expect(screen.getByRole('alert')).toHaveTextContent('Only 18 seats remaining for this event.')
    expect(screen.getByRole('button', { name: /^Book Tickets/ })).toBeDisabled()

    await user.clear(quantity)
    await user.type(quantity, '1.5')
    expect(screen.getByRole('alert')).toHaveTextContent('Quantity must be a whole number of at least 1.')
  })

  it('records only a demo confirmation and updates the displayed availability', async () => {
    const user = userEvent.setup()
    renderEvent('/events/1')

    const quantity = screen.getByRole('spinbutton', { name: 'Ticket quantity' })
    await user.clear(quantity)
    await user.type(quantity, '18')
    await user.click(screen.getByRole('button', { name: 'Book Tickets · $1530.00' }))

    expect(screen.getByRole('status')).toHaveTextContent(
      'Demo booking recorded for 18 tickets to Nocturne Symphony. No real reservation was created.',
    )
    expect(quantity).toHaveValue(0)
    expect(screen.getByText('18 × Standard Admission ($85.00)')).toBeInTheDocument()
    expect(screen.getByText('SOLD OUT')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled()
  })

  it('shows only source-backed metadata for other events', () => {
    renderEvent('/events/2')

    expect(screen.getByRole('heading', { name: 'Analog Light Pavilion' })).toBeInTheDocument()
    expect(screen.getByText('Tate Modern Turbine')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'About the experience' })).not.toBeInTheDocument()
  })

  it('does not substitute event data when the route id is unknown', () => {
    renderEvent('/events/999')

    expect(screen.getByRole('heading', { name: 'Event not found.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Back to Eventra Atlas/ })).toHaveAttribute('href', '/#atlas')
  })
})
