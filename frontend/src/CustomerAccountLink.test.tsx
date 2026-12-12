import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, useLocation } from 'react-router-dom'
import CustomerAccountLink from './CustomerAccountLink'
import { getCurrentUser, type CurrentUser } from './api/auth'
import { saveSession } from './api/session'
import { AuthProvider } from './auth/AuthContext'

vi.mock('./api/auth', () => ({ getCurrentUser: vi.fn() }))

const customer: CurrentUser = {
  id: 'customer-1',
  name: 'Alex Morgan',
  email: 'alex@example.test',
  role: 'CUSTOMER',
  created_at: '2026-01-15T10:00:00Z',
}

function CurrentPath() {
  const location = useLocation()
  return <output aria-label="Current path">{location.pathname}</output>
}

function renderAccount(
  role: 'CUSTOMER' | 'ADMIN' = 'CUSTOMER',
  variant: 'default' | 'admin-workspace' = 'default',
) {
  saveSession({ accessToken: 'account-menu-token', role })
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <CustomerAccountLink
          className={variant === 'admin-workspace' ? 'admin-account-menu' : 'sign-in-link'}
          variant={variant}
        />
        <button type="button">Outside menu</button>
        <CurrentPath />
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Account' }))
  return screen.findByRole('menu', { name: 'Account menu' })
}

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getCurrentUser).mockResolvedValue(customer)
})

describe('CustomerAccountLink', () => {
  it('shows customer identity and customer-only navigation options', async () => {
    const user = userEvent.setup()
    renderAccount()

    const menu = await openMenu(user)
    expect(await within(menu).findByText('Alex Morgan')).toBeInTheDocument()
    expect(within(menu).getByText('alex@example.test')).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'My Profile' })).toHaveAttribute('href', '/profile')
    expect(within(menu).getByRole('menuitem', { name: 'My Bookings' })).toHaveAttribute('href', '/my-bookings')
    expect(within(menu).queryByRole('menuitem', { name: 'Admin Dashboard' })).not.toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Logout' })).toBeInTheDocument()
    expect(getCurrentUser).toHaveBeenCalledOnce()
  })

  it('shows admin-only dashboard navigation and the admin profile route', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ ...customer, role: 'ADMIN' })
    const user = userEvent.setup()
    renderAccount('ADMIN')

    const menu = await openMenu(user)
    expect(await within(menu).findByText('Alex Morgan')).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'My Profile' })).toHaveAttribute('href', '/admin/settings')
    expect(within(menu).getByRole('menuitem', { name: 'Admin Dashboard' })).toHaveAttribute('href', '/admin')
    expect(within(menu).queryByRole('menuitem', { name: 'My Bookings' })).not.toBeInTheDocument()
  })

  it('uses admin workspace labels for the shared admin header menu', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ ...customer, role: 'ADMIN' })
    const user = userEvent.setup()
    renderAccount('ADMIN', 'admin-workspace')

    const menu = await openMenu(user)
    expect(await within(menu).findByText('Alex Morgan')).toBeInTheDocument()
    expect(within(menu).getByText('alex@example.test')).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Admin Profile / Settings' })).toHaveAttribute(
      'href',
      '/admin/settings',
    )
    expect(within(menu).getByRole('menuitem', { name: 'City Operations' })).toHaveAttribute('href', '/admin')
    expect(within(menu).getByRole('menuitem', { name: 'Logout' })).toBeInTheDocument()
  })

  it('logs out through AuthContext and redirects to sign in', async () => {
    const user = userEvent.setup()
    renderAccount()

    const menu = await openMenu(user)
    await user.click(within(menu).getByRole('menuitem', { name: 'Logout' }))

    expect(window.sessionStorage.getItem('eventra.auth.session')).toBeNull()
    expect(await screen.findByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/sign-in')
    expect(screen.getByLabelText('Current path')).toHaveTextContent('/sign-in')
  })

  it('closes after a menu item is selected', async () => {
    const user = userEvent.setup()
    renderAccount()

    const menu = await openMenu(user)
    await user.click(within(menu).getByRole('menuitem', { name: 'My Bookings' }))

    expect(screen.getByLabelText('Current path')).toHaveTextContent('/my-bookings')
    expect(screen.queryByRole('menu', { name: 'Account menu' })).not.toBeInTheDocument()
  })

  it('closes when the user clicks outside the dropdown', async () => {
    const user = userEvent.setup()
    renderAccount()

    await openMenu(user)
    await user.click(screen.getByRole('button', { name: 'Outside menu' }))

    expect(screen.queryByRole('menu', { name: 'Account menu' })).not.toBeInTheDocument()
  })

  it('supports arrow-key navigation and closes on Escape with focus returned to Account', async () => {
    const user = userEvent.setup()
    renderAccount()

    await openMenu(user)
    const trigger = screen.getByRole('button', { name: 'Account' })
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'My Profile' })).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'My Bookings' })).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('menuitem', { name: 'Logout' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Account menu' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})
