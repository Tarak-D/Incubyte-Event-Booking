import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminProfileSettings from './AdminProfileSettings'
import { getCurrentUser, type CurrentUser } from './api/auth'
import { AuthProvider } from './auth/AuthContext'

vi.mock('./api/auth', () => ({
  getCurrentUser: vi.fn(),
}))

const adminUser: CurrentUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Riya Shah',
  email: 'riya.shah@example.test',
  role: 'ADMIN',
  created_at: '2025-03-14T09:00:00Z',
}

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getCurrentUser).mockResolvedValue(adminUser)
})

function renderSettings() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminProfileSettings />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('AdminProfileSettings', () => {
  it('shows a loading state while the authenticated profile is requested', () => {
    vi.mocked(getCurrentUser).mockReturnValue(new Promise<CurrentUser>(() => {}))
    renderSettings()

    expect(screen.getByRole('status')).toHaveTextContent('Loading administrator profile')
  })

  it('displays the authenticated administrator identity and creation date', async () => {
    renderSettings()

    expect(await screen.findByText('Riya Shah')).toBeInTheDocument()
    expect(screen.getByText('riya.shah@example.test')).toBeInTheDocument()
    expect(screen.getByText('ADMIN', { selector: '.admin-profile-value' })).toBeInTheDocument()
    expect(screen.getByText(/14 March 2025/)).toBeInTheDocument()
    expect(getCurrentUser).toHaveBeenCalledOnce()
  })

  it('shows API errors and retries without inventing account details', async () => {
    const user = userEvent.setup()
    vi.mocked(getCurrentUser)
      .mockRejectedValueOnce(new Error('Profile API is unavailable.'))
      .mockResolvedValueOnce(adminUser)
    renderSettings()

    expect(await screen.findByRole('alert')).toHaveTextContent('Profile API is unavailable.')
    expect(screen.queryByText('Riya Shah')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Riya Shah')).toBeInTheDocument()
    expect(getCurrentUser).toHaveBeenCalledTimes(2)
  })

  it('does not present a non-admin response as an administrator profile', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      ...adminUser,
      role: 'CUSTOMER',
    })
    renderSettings()

    expect(await screen.findByRole('alert')).toHaveTextContent('This account does not have administrator access.')
    expect(screen.queryByText('Riya Shah')).not.toBeInTheDocument()
    expect(screen.queryByText('riya.shah@example.test')).not.toBeInTheDocument()
  })

  it('does not show preview identity fields, city editions, or local preferences', async () => {
    renderSettings()

    expect(await screen.findByText('Riya Shah')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Preview Profile Changes' })).not.toBeInTheDocument()
    expect(screen.queryByText(/London Edition|Berlin Edition|Tokyo Edition|Low-Capacity Seat Warnings|Cancellation & Seat Restoration Feed/i)).not.toBeInTheDocument()
  })

  it('keeps password management unavailable without collecting credentials', async () => {
    const user = userEvent.setup()
    renderSettings()

    const passwordSection = await screen.findByRole('region', { name: /Security & Password/ })
    expect(passwordSection.querySelectorAll('input')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Update Password' })).toBeDisabled()
    expect(screen.getByText(/Password management is unavailable/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Update Password' }))

    expect(getCurrentUser).toHaveBeenCalledOnce()
  })
})
