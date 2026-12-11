import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminEventManagement from './AdminEventManagement'

afterEach(cleanup)

function renderInventory() {
  return render(
    <MemoryRouter>
      <AdminEventManagement />
    </MemoryRouter>,
  )
}

describe('AdminEventManagement', () => {
  it('renders the local catalog without presenting live operations as available', () => {
    renderInventory()

    expect(screen.getByRole('heading', { name: 'Event Inventory Studio' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getAllByText('Status unavailable').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/sample|not live/i).length).toBeGreaterThan(0)
    expect(screen.queryByText(/Claire Vance|Marcus Reid|Elena Rostova/)).not.toBeInTheDocument()
  })

  it('filters catalog events by search and category', async () => {
    const user = userEvent.setup()
    renderInventory()

    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'Systems')

    expect(screen.getByRole('row', { name: /Systems & Cinema Forum/ })).toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Nocturne Symphony/ })).not.toBeInTheDocument()

    await user.clear(screen.getByRole('searchbox', { name: 'Search events' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by category' }), 'Sports')

    expect(screen.getByRole('row', { name: /Thames Midnight 10K/ })).toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Nocturne Symphony/ })).not.toBeInTheDocument()
  })

  it('keeps an event after the delete preview is confirmed', async () => {
    const user = userEvent.setup()
    renderInventory()

    const eventRow = screen.getByRole('row', { name: /EVT-2026-014/ })
    await user.click(within(eventRow).getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Confirm Preview' }))

    expect(screen.getByRole('status')).toHaveTextContent('No event was deleted')
    expect(screen.getByRole('row', { name: /EVT-2026-014/ })).toBeInTheDocument()
  })

  it('keeps edit changes temporary and does not change catalog data', async () => {
    const user = userEvent.setup()
    renderInventory()

    const eventRow = screen.getByRole('row', { name: /EVT-2026-014/ })
    await user.click(within(eventRow).getByRole('button', { name: 'Edit' }))

    const titleInput = screen.getByRole('textbox', { name: 'Event title' })
    await user.clear(titleInput)
    await user.type(titleInput, 'Temporary title')
    await user.click(screen.getByRole('button', { name: 'Preview Changes' }))

    expect(screen.getByRole('status')).toHaveTextContent('No event data was changed or saved')
    expect(screen.getByRole('row', { name: /Nocturne Symphony: Glass & Brass/ })).toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Temporary title/ })).not.toBeInTheDocument()
  })
})
