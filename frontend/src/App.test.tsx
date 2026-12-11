import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

afterEach(cleanup)

function renderHomepage() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
}

describe('Discovery homepage', () => {
  it('renders the Eventra discovery sections and event listings', () => {
    renderHomepage()

    expect(screen.getByRole('heading', { name: 'DISCOVER' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'THE CULTURE INDEX' })).toBeInTheDocument()
    expect(screen.getByText('(5 EVENTS)')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Interactive London event atlas map/i })).toBeInTheDocument()
  })

  it('keeps map markers and coordinate selection in sync with the preview', async () => {
    const user = userEvent.setup()
    renderHomepage()

    await user.click(screen.getByRole('button', { name: 'Event 02: Analog Light Pavilion' }))

    const preview = screen.getByRole('article', { name: 'Selected event preview' })
    expect(within(preview).getByRole('heading', { name: 'Analog Light Pavilion' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coordinate 02: Arts · Analog Light Pavilion' })).toHaveClass('selected')
    expect(within(preview).getByRole('link', { name: 'Explore Event' })).toHaveAttribute('href', '/events/2')
  })

  it('filters the event cards by category and submitted search', async () => {
    const user = userEvent.setup()
    renderHomepage()

    await user.click(screen.getByRole('tab', { name: /Music/ }))
    expect(screen.getByText('(1 EVENT)')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Velvet Room Vinyl Session' })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /All Events/ }))
    await user.type(screen.getByRole('searchbox', { name: 'Search events, venues, artists' }), 'nightjar')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.getByText('(1 EVENT)')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Velvet Room Vinyl Session' })).toBeInTheDocument()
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
