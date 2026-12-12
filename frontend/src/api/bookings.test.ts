import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createBooking } from './bookings'

const { mockPost } = vi.hoisted(() => ({ mockPost: vi.fn() }))

vi.mock('./client', () => ({
  default: {
    post: mockPost,
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockPost.mockResolvedValue({ data: { id: 'booking-1' } })
})

describe('createBooking', () => {
  it('preserves the legacy quantity request shape', async () => {
    await createBooking('event-1', 2)

    expect(mockPost).toHaveBeenCalledWith('/api/events/event-1/book', { tickets: 2 })
  })

  it('submits actual selected seat IDs for assigned-seat events', async () => {
    await createBooking('event-1', ['seat-a1', 'seat-b3'])

    expect(mockPost).toHaveBeenCalledWith('/api/events/event-1/book', {
      seat_ids: ['seat-a1', 'seat-b3'],
    })
  })
})
