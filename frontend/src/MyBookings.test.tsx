import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import MyBookings from './MyBookings'

afterEach(cleanup)

function renderBookings() {
  return render(
    <MemoryRouter>
      <MyBookings />
    </MemoryRouter>,
  )
}

describe('MyBookings', () => {
  it('shows unavailable history rather than sample bookings or statuses', () => {
    renderBookings()

    expect(screen.getByRole('heading', { name: 'Booking history is unavailable' })).toBeInTheDocument()
    expect(screen.queryByText(/Claire Vance|Nocturne Symphony|Analog Light Pavilion/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel Booking' })).not.toBeInTheDocument()
    expect(screen.getByText('Cancellation controls are unavailable until verified bookings and the cancellation service are connected.')).toBeInTheDocument()
  })

  it('switches between upcoming and past/cancelled booking panels', async () => {
    const user = userEvent.setup()
    renderBookings()

    const upcomingTab = screen.getByRole('tab', { name: /Upcoming Bookings/ })
    const pastTab = screen.getByRole('tab', { name: /Past & Cancelled/ })

    expect(upcomingTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: /Upcoming Bookings/ })).toBeVisible()

    await user.click(pastTab)

    expect(pastTab).toHaveAttribute('aria-selected', 'true')
    expect(upcomingTab).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tabpanel', { name: /Past & Cancelled/ })).toBeVisible()
    expect(screen.getByText('Past and cancelled booking statuses will appear when booking history is connected.')).toBeInTheDocument()
  })
})
