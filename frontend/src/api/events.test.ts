import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addEventSeats,
  configureEventSeats,
  getEventSeatLayout,
  removeEventSeat,
} from './events'

const { mockGet, mockPost, mockPut, mockDelete } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockPut: vi.fn(),
  mockDelete: vi.fn(),
}))

vi.mock('./client', () => ({
  default: {
    get: mockGet,
    post: mockPost,
    put: mockPut,
    delete: mockDelete,
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('individual seat APIs', () => {
  const eventId = 'event-1'
  const seatId = 'seat-1'
  const layout = {
    event_id: eventId,
    booking_mode: 'assigned_seats' as const,
    seats: [{ id: seatId, row_label: 'A', seat_number: 1, status: 'available' as const }],
  }

  it('retrieves the selected event seat layout', async () => {
    mockGet.mockResolvedValue({ data: layout })

    await expect(getEventSeatLayout(eventId)).resolves.toEqual(layout)
    expect(mockGet).toHaveBeenCalledWith(`/api/events/${eventId}/seats`)
  })

  it('configures explicit seat definitions', async () => {
    const seats = [{ row_label: 'A', seat_number: 1 }]
    mockPut.mockResolvedValue({ data: layout })

    await expect(configureEventSeats(eventId, seats)).resolves.toEqual(layout)
    expect(mockPut).toHaveBeenCalledWith(`/api/events/${eventId}/seats`, { seats })
  })

  it('removes or retires a seat through the event seat API', async () => {
    const result = { seat_id: seatId, retired: true, available_seats: 0 }
    mockDelete.mockResolvedValue({ data: result })

    await expect(removeEventSeat(eventId, seatId)).resolves.toEqual(result)
    expect(mockDelete).toHaveBeenCalledWith(`/api/events/${eventId}/seats/${seatId}`)
  })
})

describe('addEventSeats', () => {
  it('posts the requested quantity to the selected event and returns live availability', async () => {
    const response = {
      id: 'a7e04324-1637-4e8d-a330-2f247fb132aa',
      available_seats: 27,
    }
    mockPost.mockResolvedValue({ data: response })

    await expect(addEventSeats(response.id, 6)).resolves.toEqual(response)

    expect(mockPost).toHaveBeenCalledWith(
      `/api/events/${response.id}/add-seats`,
      { seats: 6 },
    )
  })
})
