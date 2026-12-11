import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminSeatExplorer from './AdminSeatExplorer'

afterEach(cleanup)

function renderSeatExplorer() {
  return render(
    <MemoryRouter>
      <AdminSeatExplorer />
    </MemoryRouter>,
  )
}

describe('AdminSeatExplorer', () => {
  it('shows catalog events and unavailable seat inventory without invented counts or seats', () => {
    renderSeatExplorer()

    expect(screen.getByRole('heading', { name: 'Seat Management' })).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(6)
    expect(screen.getByRole('heading', { name: 'Barbican Concert Hall' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Capacity summary' })).toHaveTextContent(
      'Total SeatsUnavailableAvailable SeatsUnavailableBooked SeatsUnavailable',
    )
    expect(screen.getByRole('heading', { name: 'Live seat inventory is unavailable' })).toBeInTheDocument()
    expect(screen.queryByRole('gridcell')).not.toBeInTheDocument()
    expect(screen.queryByText(/EV-2026-\d{4}|Seat [A-Z]-\d+/)).not.toBeInTheDocument()
  })

  it('changes only the selected catalog event', async () => {
    const user = userEvent.setup()
    renderSeatExplorer()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Select event' }), '2')

    expect(screen.getByRole('heading', { name: 'Tate Modern Turbine' })).toBeInTheDocument()
    expect(screen.getByText('Analog Light Pavilion · EVT-2026-022 · Sun 19 Oct 2026 · 18:30')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Live seat inventory is unavailable' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Capacity summary' })).toHaveTextContent(
      'Total SeatsUnavailableAvailable SeatsUnavailableBooked SeatsUnavailable',
    )
  })

  it('keeps every seat mutation action disabled and opens no dialogs', async () => {
    const user = userEvent.setup()
    renderSeatExplorer()

    const addSeatButton = screen.getByRole('button', { name: 'Add Seat' })
    const editSeatButton = screen.getByRole('button', { name: 'Edit Seat' })
    const deleteSeatButton = screen.getByRole('button', { name: 'Delete Seat' })

    expect(addSeatButton).toBeDisabled()
    expect(editSeatButton).toBeDisabled()
    expect(deleteSeatButton).toBeDisabled()

    await user.click(addSeatButton)
    await user.click(editSeatButton)
    await user.click(deleteSeatButton)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
