import api from './client'

export type EventBookingMode = 'legacy_aggregate' | 'assigned_seats'
export type SeatStatus = 'available' | 'booked' | 'retired'

export interface ApiEvent {
  id: string
  event_code: string
  name: string
  venue: string
  category: string
  event_datetime: string
  ticket_price: string
  available_seats: number
  booking_mode: EventBookingMode
}

export interface EventSeat {
  id: string
  row_label: string
  seat_number: number
  status: SeatStatus
}

export interface EventSeatLayout {
  event_id: string
  booking_mode: EventBookingMode
  seats: EventSeat[]
}

export interface SeatLayoutEntry {
  row_label: string
  seat_number: number
}

export interface SeatRemovalResponse {
  seat_id: string
  retired: boolean
  available_seats: number
}

export interface EventQuery {
  name?: string
  venue?: string
  category?: string
  start_date?: string
  end_date?: string
  min_price?: number
  max_price?: number
}

export interface EventWritePayload {
  event_code: string
  name: string
  venue: string
  category: string
  event_datetime: string
  ticket_price: string
  available_seats: number
}

export interface AddSeatsResponse {
  id: string
  available_seats: number
}

export async function listEvents(): Promise<ApiEvent[]> {
  const response = await api.get<ApiEvent[]>('/api/events')
  return response.data
}

export async function addEventSeats(eventId: string, seats: number): Promise<AddSeatsResponse> {
  const response = await api.post<AddSeatsResponse>(`/api/events/${eventId}/add-seats`, { seats })
  return response.data
}

export async function getEventSeatLayout(eventId: string): Promise<EventSeatLayout> {
  const response = await api.get<EventSeatLayout>(`/api/events/${eventId}/seats`)
  return response.data
}

export async function configureEventSeats(
  eventId: string,
  seats: SeatLayoutEntry[],
): Promise<EventSeatLayout> {
  const response = await api.put<EventSeatLayout>(`/api/events/${eventId}/seats`, { seats })
  return response.data
}

export async function removeEventSeat(
  eventId: string,
  seatId: string,
): Promise<SeatRemovalResponse> {
  const response = await api.delete<SeatRemovalResponse>(
    `/api/events/${eventId}/seats/${seatId}`,
  )
  return response.data
}

export async function searchEvents(query: EventQuery): Promise<ApiEvent[]> {
  const response = await api.get<ApiEvent[]>('/api/events/search', { params: query })
  return response.data
}

export async function getEvent(eventId: string): Promise<ApiEvent> {
  const events = await listEvents()
  const event = events.find((item) => item.id === eventId)
  if (!event) throw new Error('This event is no longer available.')
  return event
}

export async function createEvent(payload: EventWritePayload): Promise<ApiEvent> {
  const response = await api.post<ApiEvent>('/api/events', payload)
  return response.data
}

export async function updateEvent(eventId: string, payload: EventWritePayload): Promise<ApiEvent> {
  const response = await api.put<ApiEvent>(`/api/events/${eventId}`, payload)
  return response.data
}

export async function deleteEvent(eventId: string): Promise<void> {
  await api.delete(`/api/events/${eventId}`)
}
