import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from './client'
import { listAdminBookings, type AdminBookingsPage } from './adminBookings'

vi.mock('./client', () => ({
  default: {
    get: vi.fn(),
  },
}))

const page: AdminBookingsPage = {
  items: [],
  total: 0,
  limit: 10,
  offset: 20,
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('admin bookings API', () => {
  it('requests a paginated, filtered admin booking page', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: page } as never)

    await expect(listAdminBookings({
      status: 'cancelled',
      search: '  mira@example.com ',
      limit: 10,
      offset: 20,
    })).resolves.toEqual(page)

    expect(api.get).toHaveBeenCalledWith('/api/admin/bookings', {
      params: {
        status: 'cancelled',
        search: 'mira@example.com',
        limit: 10,
        offset: 20,
      },
    })
  })

  it('supplies safe pagination defaults when no query options are provided', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: page } as never)

    await listAdminBookings()

    expect(api.get).toHaveBeenCalledWith('/api/admin/bookings', {
      params: { limit: 25, offset: 0 },
    })
  })
})
