import api from './client'
import type { ApiEvent } from './events'

export type BookingStatus = 'confirmed' | 'cancelled'

export interface BookingSeat {
  seat_id: string
  row_label: string
  seat_number: number
}

export interface Booking {
  id: string
  user_id: string
  event_id: string
  event: Pick<ApiEvent, 'id' | 'event_code' | 'name' | 'event_datetime'>
  tickets: number
  total_price: string
  booked_at: string
  status: BookingStatus
  seats: BookingSeat[]
}

export interface CancelBookingResult {
  id: string
  status: BookingStatus
  tickets_restored: number
  available_seats: number
}

export async function createBooking(
  eventId: string,
  selection: number | string[],
): Promise<Booking> {
  const payload = typeof selection === 'number'
    ? { tickets: selection }
    : { seat_ids: selection }
  const response = await api.post<Booking>(`/api/events/${eventId}/book`, payload)
  return response.data
}

export async function listMyBookings(): Promise<Booking[]> {
  const response = await api.get<Booking[]>('/api/bookings/me')
  return response.data
}

export async function cancelBooking(bookingId: string): Promise<CancelBookingResult> {
  const response = await api.post<CancelBookingResult>(`/api/bookings/${bookingId}/cancel`)
  return response.data
}
