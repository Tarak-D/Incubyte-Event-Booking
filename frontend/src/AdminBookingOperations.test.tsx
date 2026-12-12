import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminBookingOperations from './AdminBookingOperations'

afterEach(cleanup)

function renderBookingOperations() {
  return render(
    <MemoryRouter>
      <AdminBookingOperations />
    </MemoryRouter>,
  )
}

describe('AdminBookingOperations', () => {
  it('renders the Stitch reservation ledger with a clear unavailable-data state', () => {
    renderBookingOperations()

    expect(screen.getByRole('heading', { name: 'Booking Operations' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Booking records unavailable' })).toBeInTheDocument()
    expect(screen.getByText(/Customer details, reservation history, payment records/)).toBeInTheDocument()
    expect(screen.queryByText(/No (?:bookings|records) (?:found|available)/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Claire Vance|Marcus Reid|Elena Rostova|EV-2026-/)).not.toBeInTheDocument()
    expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument()
  })

  it('keeps search and event/status filters disabled until booking data exists', () => {
    renderBookingOperations()

    expect(screen.getByRole('searchbox', { name: 'Search bookings' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Filter by event' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Filter by booking status' })).toBeDisabled()
    expect(screen.getByText(/cannot search or filter reservations/)).toBeInTheDocument()
  })

  it('does not provide an executable cancellation action', async () => {
    const user = userEvent.setup()
    renderBookingOperations()

    const cancelAction = screen.getByRole('button', { name: 'Cancellation unavailable' })
    expect(cancelAction).toBeDisabled()

    await user.click(cancelAction)

    expect(screen.getByRole('heading', { name: 'Booking records unavailable' })).toBeInTheDocument()
    expect(screen.queryByText(/cancelled successfully|booking cancelled/i)).not.toBeInTheDocument()
  })
})
