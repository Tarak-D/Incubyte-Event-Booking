import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import CustomerRegistration from './CustomerRegistration'
import { registerCustomer } from './api/auth'

vi.mock('./api/auth', () => ({ loginUser: vi.fn(), registerCustomer: vi.fn() }))

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

beforeEach(() => vi.clearAllMocks())

function renderRegistration() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<CustomerRegistration />} />
        <Route path="/sign-in" element={<p>Sign-in destination</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CustomerRegistration', () => {
  it('validates required fields and backend password length', async () => {
    const user = userEvent.setup()
    renderRegistration()

    await user.click(screen.getByRole('button', { name: 'Create Customer Account' }))

    expect(screen.getByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Password must be between 12 and 128 characters.')).toBeInTheDocument()
    expect(registerCustomer).not.toHaveBeenCalled()
  })

  it('rejects administrator-style addresses from public registration', async () => {
    const user = userEvent.setup()
    renderRegistration()

    await user.type(screen.getByLabelText('Full Name'), 'Sample Customer')
    await user.type(screen.getByLabelText('Email Address'), 'ops@example.test')
    await user.type(screen.getByLabelText('Password'), 'valid-demo-only')
    await user.click(screen.getByRole('button', { name: 'Create Customer Account' }))

    expect(screen.getByText('Administrator accounts cannot be created via public registration.')).toBeInTheDocument()
    expect(registerCustomer).not.toHaveBeenCalled()
  })

  it('registers a customer with normalized fields and redirects to sign in', async () => {
    vi.mocked(registerCustomer).mockResolvedValue({
      id: 'user-id',
      name: 'Sample Customer',
      email: 'visitor@example.test',
      role: 'CUSTOMER',
      created_at: '2026-03-01T10:00:00Z',
    })
    const user = userEvent.setup()
    renderRegistration()

    await user.type(screen.getByLabelText('Full Name'), '  Sample Customer ')
    await user.type(screen.getByLabelText('Email Address'), ' Visitor@Example.test ')
    await user.type(screen.getByLabelText('Password'), 'valid-demo-password')
    await user.click(screen.getByRole('button', { name: 'Create Customer Account' }))

    expect(registerCustomer).toHaveBeenCalledWith({
      name: 'Sample Customer',
      email: 'visitor@example.test',
      password: 'valid-demo-password',
    })
    expect(await screen.findByText('Sign-in destination')).toBeInTheDocument()
  })

  it('shows registration errors from the backend', async () => {
    vi.mocked(registerCustomer).mockRejectedValue(new Error('Email is already registered.'))
    const user = userEvent.setup()
    renderRegistration()

    await user.type(screen.getByLabelText('Full Name'), 'Sample Customer')
    await user.type(screen.getByLabelText('Email Address'), 'visitor@example.test')
    await user.type(screen.getByLabelText('Password'), 'valid-demo-password')
    await user.click(screen.getByRole('button', { name: 'Create Customer Account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered.')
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
