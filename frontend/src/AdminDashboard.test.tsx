import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboard from './AdminDashboard'

afterEach(cleanup)

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>,
  )
}

describe('AdminDashboard', () => {
  it('uses the local catalog and marks unavailable operational data', () => {
    renderDashboard()

    expect(screen.getByRole('heading', { name: 'City Operations' })).toBeInTheDocument()
    expect(screen.getByText('Catalog Events')).toBeInTheDocument()
    expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0)
    expect(screen.getByText(/Booking records · unavailable/)).toBeInTheDocument()
    expect(screen.queryByText(/Claire Vance|Marcus Reid|Elena Rostova/)).not.toBeInTheDocument()
    expect(screen.queryByText(/82 \/ 100|248 bookings|178 available/i)).not.toBeInTheDocument()
  })

  it('updates the event inspector when a map marker is selected', async () => {
    const user = userEvent.setup()
    renderDashboard()

    await user.click(screen.getByRole('button', { name: 'Select event Analog Light Pavilion' }))

    expect(screen.getByRole('button', { name: 'Select event Analog Light Pavilion' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Analog Light Pavilion' })).toBeInTheDocument()
  })

  it('links to the publish preview route', () => {
    renderDashboard()

    expect(screen.getAllByRole('link', { name: 'Publish Event' })[0]).toHaveAttribute('href', '/admin/events/new')
  })
})
