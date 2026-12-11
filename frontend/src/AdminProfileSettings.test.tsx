import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminProfileSettings from './AdminProfileSettings'

afterEach(cleanup)

function renderSettings() {
  return render(
    <MemoryRouter>
      <AdminProfileSettings />
    </MemoryRouter>,
  )
}

describe('AdminProfileSettings', () => {
  it('does not present fabricated administrator identity or access details', () => {
    renderSettings()

    expect(screen.getByRole('heading', { name: 'Profile & Studio Settings' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Identity unavailable' })).toBeInTheDocument()
    const accessSummary = screen.getByRole('region', { name: 'Access summary' })
    expect(within(accessSummary).getAllByText('Not verified')).toHaveLength(2)
    expect(accessSummary).toHaveTextContent('Unavailable')
    expect(screen.getByRole('textbox', { name: 'Administrator Name' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Operations Email' })).toHaveValue('')
    expect(screen.queryByText(/System Administrator|ops@eventra\.london|ADMIN ONLY|Full Catalog/i)).not.toBeInTheDocument()
  })

  it('keeps identity and city edition changes in a local preview only', async () => {
    const user = userEvent.setup()
    renderSettings()

    await user.type(screen.getByRole('textbox', { name: 'Administrator Name' }), 'Preview Operator')
    await user.selectOptions(screen.getByRole('combobox', { name: 'City edition preview' }), 'berlin')
    await user.click(screen.getByRole('button', { name: 'Preview Profile Changes' }))

    expect(screen.getByRole('status')).toHaveTextContent('Preview only — not saved.')
    expect(screen.getByRole('combobox', { name: 'City edition preview' })).toHaveValue('berlin')
    expect(screen.getByRole('region', { name: 'Access summary' })).toHaveTextContent('IdentityUnavailable')
  })

  it('allows only local alert preference toggles and makes no notification claim', async () => {
    const user = userEvent.setup()
    renderSettings()

    const lowCapacityToggle = screen.getByRole('checkbox', { name: 'Low-Capacity Seat Warnings preview' })
    expect(lowCapacityToggle).toBeChecked()
    await user.click(lowCapacityToggle)

    expect(lowCapacityToggle).not.toBeChecked()
    expect(screen.getByText(/not saved and do not send notifications/i)).toBeInTheDocument()
  })

  it('does not collect passwords and keeps password changes disabled', async () => {
    const user = userEvent.setup()
    renderSettings()

    const securitySection = screen.getByRole('region', { name: '03 · Security & Password' })
    expect(within(securitySection).queryByLabelText(/Current Password|New Password|Confirm Password/i)).not.toBeInTheDocument()
    expect(within(securitySection).getByRole('button', { name: 'Update Password' })).toBeDisabled()
    expect(within(securitySection).getByText(/Authentication is not connected/)).toBeInTheDocument()

    await user.click(within(securitySection).getByRole('button', { name: 'Update Password' }))

    expect(within(securitySection).queryByRole('dialog')).not.toBeInTheDocument()
  })
})
