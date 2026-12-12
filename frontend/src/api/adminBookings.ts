import api from './client'
import type { BookingStatus } from './bookings'

export type AdminBookingStatus = BookingStatus

export interface AdminBooking {
  id: string
  customer_name: string
  customer_email: string
  event_id: string
  event_code: string
  event_name: string
  tickets: number
  total_price: string
  booked_at: string
  status: AdminBookingStatus
}

export interface AdminBookingsPage {
  items: AdminBooking[]
  total: number
  limit: number
  offset: number
}

export interface AdminBookingsQuery {
  status?: AdminBookingStatus
  search?: string
  limit?: number
  offset?: number
}

export async function listAdminBookings(
  query: AdminBookingsQuery = {},
): Promise<AdminBookingsPage> {
  const search = query.search?.trim()
  const params: AdminBookingsQuery = {
    limit: query.limit ?? 25,
    offset: query.offset ?? 0,
  }
  if (query.status) params.status = query.status
  if (search) params.search = search

  const response = await api.get<AdminBookingsPage>('/api/admin/bookings', { params })
  return response.data
}
