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

  it('selects focusable event controls with Enter and Space and announces selection', async () => {
    const user = userEvent.setup()
    renderInventory()

    const analogRow = screen.getByRole('row', { name: /EVT-2026-022/ })
    const analogSelect = within(analogRow).getByRole('button', { name: 'Select event Analog Light Pavilion' })
    expect(analogSelect.tabIndex).toBe(0)
    expect(analogSelect).toHaveAttribute('aria-pressed', 'false')

    analogSelect.focus()
    expect(analogSelect).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(analogSelect).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('complementary', { name: 'Selected catalog event' }))
      .toHaveTextContent('Analog Light Pavilion')

    const forumRow = screen.getByRole('row', { name: /EVT-2026-031/ })
    const forumSelect = within(forumRow).getByRole('button', { name: 'Select event Systems & Cinema Forum' })
    forumSelect.focus()
    await user.keyboard(' ')

    expect(forumSelect).toHaveAttribute('aria-pressed', 'true')
    expect(analogSelect).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('complementary', { name: 'Selected catalog event' }))
      .toHaveTextContent('Systems & Cinema Forum')
  })

  it('traps focus in the edit dialog, closes on Escape, and restores the Edit trigger', async () => {
    const user = userEvent.setup()
    renderInventory()

    const eventRow = screen.getByRole('row', { name: /EVT-2026-014/ })
    const editTrigger = within(eventRow).getByRole('button', { name: 'Edit' })
    await user.click(editTrigger)

    const dialog = screen.getByRole('dialog', { name: 'Edit event details' })
    const titleInput = within(dialog).getByRole('textbox', { name: 'Event title' })
    const previewButton = within(dialog).getByRole('button', { name: 'Preview Changes' })
    expect(dialog).toHaveAttribute('aria-describedby', 'edit-preview-description')
    expect(titleInput).toHaveFocus()
    expect(document.querySelector('.admin-event-toolbar')).toHaveAttribute('inert')

    previewButton.focus()
    await user.tab()
    expect(titleInput).toHaveFocus()

    await user.tab({ shift: true })
    expect(previewButton).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(editTrigger).toHaveFocus()
    expect(document.querySelector('.admin-event-toolbar')).not.toHaveAttribute('inert')
  })

  it('traps focus in the delete dialog, closes on Escape, and restores the Delete trigger', async () => {
    const user = userEvent.setup()
    renderInventory()

    const eventRow = screen.getByRole('row', { name: /EVT-2026-014/ })
    const deleteTrigger = within(eventRow).getByRole('button', { name: 'Delete' })
    await user.click(deleteTrigger)

    const dialog = screen.getByRole('dialog', { name: 'Delete event from catalog?' })
    const keepButton = within(dialog).getByRole('button', { name: 'Keep Event' })
    const confirmButton = within(dialog).getByRole('button', { name: 'Confirm Preview' })
    expect(dialog).toHaveAttribute('aria-describedby', 'delete-preview-description')
    expect(keepButton).toHaveFocus()
    expect(document.querySelector('.admin-event-toolbar')).toHaveAttribute('inert')

    confirmButton.focus()
    await user.tab()
    expect(keepButton).toHaveFocus()

    await user.tab({ shift: true })
    expect(confirmButton).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(deleteTrigger).toHaveFocus()
    expect(document.querySelector('.admin-event-toolbar')).not.toHaveAttribute('inert')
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
