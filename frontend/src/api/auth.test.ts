import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCurrentUser, type CurrentUser } from './auth'

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }))

vi.mock('./client', () => ({
  default: {
    get: mockGet,
    post: vi.fn(),
  },
}))

const currentUser: CurrentUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Alex Morgan',
  email: 'alex@example.test',
  role: 'CUSTOMER',
  created_at: '2026-01-15T10:00:00Z',
}

beforeEach(() => vi.clearAllMocks())

describe('getCurrentUser', () => {
  it('uses the authenticated API client and returns the current user response', async () => {
    mockGet.mockResolvedValue({ data: currentUser })

    await expect(getCurrentUser()).resolves.toEqual(currentUser)
    expect(mockGet).toHaveBeenCalledWith('/api/auth/me')
  })
})
