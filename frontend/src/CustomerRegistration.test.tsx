import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import CustomerRegistration from './CustomerRegistration'

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

function renderRegistration() {
  return render(
    <MemoryRouter>
      <CustomerRegistration />
    </MemoryRouter>,
  )
}

describe('CustomerRegistration', () => {
  it('validates required fields and password length', async () => {
    const user = userEvent.setup()
    renderRegistration()

    await user.click(screen.getByRole('button', { name: 'Create Customer Account' }))

    expect(screen.getByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument()
  })

  it('rejects administrator-style email addresses', async () => {
    const user = userEvent.setup()
    renderRegistration()

    await user.type(screen.getByLabelText('Full Name'), 'Sample Customer')
    await user.type(screen.getByLabelText('Email Address'), 'ops@example.test')
    await user.type(screen.getByLabelText('Password'), 'valid-demo-only')
    await user.click(screen.getByRole('button', { name: 'Create Customer Account' }))

    expect(screen.getByText('Administrator accounts cannot be created via public registration.')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(window.sessionStorage.length).toBe(0)
  })

  it('shows a non-persistent preview message after valid input', async () => {
    const user = userEvent.setup()
    renderRegistration()

    await user.type(screen.getByLabelText('Full Name'), 'Sample Customer')
    await user.type(screen.getByLabelText('Email Address'), 'visitor@example.test')
    await user.type(screen.getByLabelText('Password'), 'valid-demo-only')
    await user.click(screen.getByRole('button', { name: 'Create Customer Account' }))

    expect(screen.getByRole('status')).toHaveTextContent('No persistent account was created')
    expect(screen.getByRole('status')).toHaveTextContent('no data was sent')
    expect(window.sessionStorage.length).toBe(0)
  })

  it('supports password visibility', async () => {
    const user = userEvent.setup()
    renderRegistration()

    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
  })
})
