import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import CustomerLogin from './CustomerLogin'

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

function renderLogin() {
  return render(
    <MemoryRouter>
      <CustomerLogin />
    </MemoryRouter>,
  )
}

describe('CustomerLogin', () => {
  it('shows field validation without sending credentials', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Password must be at least 6 characters.')).toBeInTheDocument()
    expect(window.sessionStorage.length).toBe(0)
  })

  it('shows a prototype-only message for valid input and does not create a session', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email Address'), 'visitor@example.test')
    await user.type(screen.getByLabelText('Password'), 'not-a-real-password')
    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(screen.getByRole('alert')).toHaveTextContent('No credentials were sent')
    expect(screen.getByRole('alert')).toHaveTextContent('no session was created')
    expect(window.sessionStorage.length).toBe(0)
  })

  it('does not grant access when the administrator tab is selected', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('tab', { name: 'Administrator' }))
    await user.type(screen.getByLabelText('Email Address'), 'admin@example.test')
    await user.type(screen.getByLabelText('Password'), 'not-a-real-password')
    await user.click(screen.getByRole('button', { name: 'Sign In to City Pulse' }))

    expect(screen.getByRole('alert')).toHaveTextContent('no role was granted')
    expect(screen.queryByRole('link', { name: 'Create Account' })).not.toBeInTheDocument()
    expect(window.sessionStorage.length).toBe(0)
  })

  it('supports password visibility and prototype-only password-reset feedback', async () => {
    const user = userEvent.setup()
    renderLogin()

    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(screen.getByRole('alert')).toHaveTextContent('No reset email has been sent')
  })
})
