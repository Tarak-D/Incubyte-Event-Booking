import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import CustomerLogin from './CustomerLogin'
import { AuthProvider } from './auth/AuthContext'
import { loginUser } from './api/auth'

vi.mock('./api/auth', () => ({ loginUser: vi.fn(), registerCustomer: vi.fn() }))

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

beforeEach(() => vi.clearAllMocks())

function renderLogin(path: string | { pathname: string; state?: unknown } = '/sign-in') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/sign-in" element={<CustomerLogin />} />
          <Route path="/admin" element={<p>Admin area</p>} />
          <Route path="/" element={<p>Home area</p>} />
          <Route path="/events/:eventId" element={<p>Event area</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('CustomerLogin', () => {
  it('validates required fields without sending credentials', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(loginUser).not.toHaveBeenCalled()
  })

  it('authenticates a customer and stores the access token in the session', async () => {
    vi.mocked(loginUser).mockResolvedValue({
      access_token: 'customer-token',
      token_type: 'bearer',
      role: 'CUSTOMER',
    })
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email Address'), '  Visitor@Example.test ')
    await user.type(screen.getByLabelText('Password'), 'a-valid-password')
    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(loginUser).toHaveBeenCalledWith('visitor@example.test', 'a-valid-password')
    expect(await screen.findByText('Home area')).toBeInTheDocument()
    expect(window.sessionStorage.getItem('eventra.auth.session')).toContain('customer-token')
  })

  it('does not grant access when the selected account role differs from the server role', async () => {
    vi.mocked(loginUser).mockResolvedValue({
      access_token: 'admin-token',
      token_type: 'bearer',
      role: 'ADMIN',
    })
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email Address'), 'admin@example.test')
    await user.type(screen.getByLabelText('Password'), 'a-valid-password')
    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This account has ADMIN access.')
    expect(window.sessionStorage.getItem('eventra.auth.session')).toBeNull()
  })

  it('shows backend login errors without creating a session', async () => {
    vi.mocked(loginUser).mockRejectedValue(new Error('Invalid email or password.'))
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email Address'), 'visitor@example.test')
    await user.type(screen.getByLabelText('Password'), 'incorrect-password')
    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
    expect(window.sessionStorage.getItem('eventra.auth.session')).toBeNull()
  })

  it('restores a protected destination after successful login', async () => {
    vi.mocked(loginUser).mockResolvedValue({
      access_token: 'customer-token',
      token_type: 'bearer',
      role: 'CUSTOMER',
    })
    const user = userEvent.setup()
    renderLogin({ pathname: '/sign-in', state: { from: { pathname: '/events/event-1' } } })

    await user.type(screen.getByLabelText('Email Address'), 'visitor@example.test')
    await user.type(screen.getByLabelText('Password'), 'a-valid-password')
    await user.click(screen.getByRole('button', { name: 'Sign In to Eventra' }))

    expect(await screen.findByText('Event area')).toBeInTheDocument()
  })

  it('supports password visibility and reset guidance', async () => {
    const user = userEvent.setup()
    renderLogin()

    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Password reset is not available yet.')
  })
})
