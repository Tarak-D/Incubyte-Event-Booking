import api from './client'

export interface ApiEvent {
  id: string
  event_code: string
  name: string
  venue: string
  category: string
  event_datetime: string
  ticket_price: string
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

export async function listEvents(): Promise<ApiEvent[]> {
  const response = await api.get<ApiEvent[]>('/api/events')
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
