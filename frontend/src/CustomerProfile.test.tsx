import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import CustomerProfile from './CustomerProfile'

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

function renderProfile() {
  return render(
    <MemoryRouter>
      <CustomerProfile />
    </MemoryRouter>,
  )
}

describe('CustomerProfile', () => {
  it('does not display fictional customer data', () => {
    renderProfile()

    expect(screen.getByText('No customer profile available')).toBeInTheDocument()
    expect(screen.getByText('Account details are not loaded')).toBeInTheDocument()
    expect(screen.queryByText(/Claire Vance|claire\.vance@/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Full Name')).toHaveValue('')
    expect(screen.getByLabelText('Email Address')).toHaveValue('')
  })

  it('validates profile fields and clearly marks edits as local only', async () => {
    const user = userEvent.setup()
    renderProfile()

    await user.click(screen.getByRole('button', { name: 'Preview Profile Changes' }))
    expect(screen.getByText('Name is required.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()

    const nameInput = screen.getByLabelText('Full Name')
    await user.click(nameInput)
    await user.paste('Sample Person')
    const emailInput = screen.getByLabelText('Email Address')
    await user.click(emailInput)
    await user.paste('person@example.test')
    await user.click(screen.getByRole('button', { name: 'Preview Profile Changes' }))

    expect(screen.getByRole('status')).toHaveTextContent('Changes were not saved or sent to a service.')
    expect(screen.getByText('Sample Person')).toBeInTheDocument()
    expect(screen.getByText('LOCAL PREVIEW · NOT SAVED')).toBeInTheDocument()
    expect(window.sessionStorage.length).toBe(0)
  })

  it('keeps preference choices transient and labelled as a preview', async () => {
    const user = userEvent.setup()
    renderProfile()

    await user.click(screen.getByRole('checkbox', { name: /Booking & Schedule Alerts/ }))

    expect(screen.getByRole('status')).toHaveTextContent('local preview only and are not saved')
    expect(window.sessionStorage.length).toBe(0)
  })

  it('validates password inputs and does not claim an update', async () => {
    const user = userEvent.setup()
    renderProfile()

    await user.type(screen.getByLabelText('Current Password'), 'old-password')
    await user.type(screen.getByLabelText('New Password'), 'new-password')
    await user.type(screen.getByLabelText('Confirm Password'), 'different-password')
    await user.click(screen.getByRole('button', { name: 'Preview Password Change' }))

    expect(screen.getByText('New passwords do not match.')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('no password was changed')

    await user.clear(screen.getByLabelText('Confirm Password'))
    await user.type(screen.getByLabelText('Confirm Password'), 'new-password')
    await user.click(screen.getByRole('button', { name: 'Preview Password Change' }))

    expect(screen.getByRole('status')).toHaveTextContent('No password was changed or sent.')
    expect(window.sessionStorage.length).toBe(0)
  })
})
