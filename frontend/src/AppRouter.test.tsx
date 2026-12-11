import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AppRouter from './AppRouter'

afterEach(cleanup)

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRouter />
    </MemoryRouter>,
  )
}

describe('App routes', () => {
  it('keeps the discovery homepage at the root path', () => {
    renderAt('/')

    expect(screen.getByRole('heading', { name: 'DISCOVER' })).toBeInTheDocument()
  })

  it('opens the matching detail route from an event card', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(screen.getAllByRole('link', { name: 'View Event' })[0])

    expect(screen.getByRole('heading', { name: 'Analog Light Pavilion' })).toBeInTheDocument()
  })

  it('opens the selected event from the City Atlas preview', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(screen.getByRole('button', { name: 'Event 03: Systems & Cinema Forum' }))
    await user.click(screen.getAllByRole('link', { name: 'Explore Event' })[0])

    expect(screen.getByRole('heading', { name: 'Systems & Cinema Forum' })).toBeInTheDocument()
  })

  it('opens the customer login route', () => {
    renderAt('/sign-in')

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('opens the customer registration route', () => {
    renderAt('/register')

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
  })

  it('navigates between registration and login routes', async () => {
    const user = userEvent.setup()
    renderAt('/register')

    await user.click(screen.getAllByRole('link', { name: 'Sign In' })[0])

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('opens the bookings route without inventing reservation records', () => {
    renderAt('/my-bookings')

    expect(screen.getByRole('heading', { name: 'My Bookings' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Booking history is unavailable' })).toBeInTheDocument()
  })

  it('opens the profile route without inventing customer identity', () => {
    renderAt('/profile')

    expect(screen.getByRole('heading', { name: 'Customer Profile' })).toBeInTheDocument()
    expect(screen.getByText('No customer profile available')).toBeInTheDocument()
  })

  it('opens the City Operations admin preview route', () => {
    renderAt('/admin')

    expect(screen.getByRole('heading', { name: 'City Operations' })).toBeInTheDocument()
    expect(screen.getByText('Admin interface preview. No authentication or authorization is connected.')).toBeInTheDocument()
  })

  it('opens the Event Inventory admin preview route', () => {
    renderAt('/admin/events')

    expect(screen.getByRole('heading', { name: 'Event Inventory Studio' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('navigates from inventory to the publish preview and back', async () => {
    const user = userEvent.setup()
    renderAt('/admin/events')

    await user.click(screen.getAllByRole('link', { name: 'Publish Event' })[0])

    expect(screen.getByRole('heading', { name: 'Publishing Workspace' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: '← Inventory' }))

    expect(screen.getByRole('heading', { name: 'Event Inventory Studio' })).toBeInTheDocument()
  })
})
