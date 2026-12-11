export type EventCategory = 'Arts' | 'Music' | 'Sports' | 'Technology' | 'Theatre'

export interface EventItem {
  id: number
  code: string
  category: EventCategory
  title: string
  detailTitle?: string
  venue: string
  location: string
  date: string
  dateLabel: string
  detailDateLabel: string
  time: string
  price: number
  seats: number
  image: string
  imageAlt: string
  keywords: string
  markerPosition: { top: string; left: string }
  markerTone: 'blue' | 'coral'
  venueAddress?: string
  doorsAndDuration?: string
  description?: readonly string[]
  atlasNote?: string
}

export const events: EventItem[] = [
  {
    id: 1,
    code: 'EVT-2026-014',
    category: 'Music',
    title: 'Nocturne Symphony',
    detailTitle: 'Nocturne Symphony: Glass & Brass',
    venue: 'Barbican Concert Hall',
    location: 'Barbican',
    date: '2026-10-18T20:00:00',
    dateLabel: 'Sat 18 Oct',
    detailDateLabel: 'Sat 18 Oct 2026 · 20:00',
    time: '20:00',
    price: 85,
    seats: 18,
    image: '/assets/images/featured_symphony.jpg',
    imageAlt: 'Nocturne Symphony performing inside a monumental concert hall',
    keywords: 'orchestral strings brass glass',
    markerPosition: { top: '25%', left: '50%' },
    markerTone: 'blue',
    venueAddress: 'Silk Street, London EC2Y 8DS',
    doorsAndDuration: 'Doors open 19:15 · 150 min',
    description: [
      "Set inside the raw concrete acoustics of Barbican's main auditorium, Nocturne Symphony pairs a 38-piece contemporary string and brass ensemble with slow-moving architectural light sculptures.",
      "The programme moves from minimalist nocturnal compositions to spatial brass fanfares designed specifically for the hall's tiered timber balconies. Late entry is held until the end of the opening movement.",
    ],
    atlasNote: '4 min walk from Barbican Station · Step-free auditorium access',
  },
  {
    id: 2,
    code: 'EVT-2026-022',
    category: 'Arts',
    title: 'Analog Light Pavilion',
    venue: 'Tate Modern Turbine',
    location: 'Bankside',
    date: '2026-10-19T18:30:00',
    dateLabel: 'Sun 19 Oct',
    detailDateLabel: 'Sun 19 Oct 2026 · 18:30',
    time: '18:30',
    price: 70,
    seats: 12,
    image: '/assets/images/event_art_pavilion.jpg',
    imageAlt: 'Immersive light installation at Analog Light Pavilion',
    keywords: 'installation gallery light',
    markerPosition: { top: '56%', left: '58%' },
    markerTone: 'coral',
  },
  {
    id: 3,
    code: 'EVT-2026-031',
    category: 'Technology',
    title: 'Systems & Cinema Forum',
    venue: 'BFI Southbank',
    location: 'Southbank',
    date: '2026-10-22T09:30:00',
    dateLabel: 'Wed 22 Oct',
    detailDateLabel: 'Wed 22 Oct 2026 · 09:30',
    time: '09:30',
    price: 145,
    seats: 34,
    image: '/assets/images/event_tech_summit.jpg',
    imageAlt: 'Systems and Cinema design forum stage',
    keywords: 'design technology film summit',
    markerPosition: { top: '53%', left: '38%' },
    markerTone: 'blue',
  },
  {
    id: 4,
    code: 'EVT-2026-044',
    category: 'Theatre',
    title: 'The Glass Meridian',
    venue: 'Soho Theatre',
    location: 'Soho',
    date: '2026-10-24T19:30:00',
    dateLabel: 'Fri 24 Oct',
    detailDateLabel: 'Fri 24 Oct 2026 · 19:30',
    time: '19:30',
    price: 65,
    seats: 9,
    image: '/assets/images/event_theatre_stage.jpg',
    imageAlt: 'The Glass Meridian theatre performance',
    keywords: 'stage performance drama',
    markerPosition: { top: '35%', left: '27%' },
    markerTone: 'coral',
  },
  {
    id: 5,
    code: 'EVT-2026-058',
    category: 'Music',
    title: 'Velvet Room Vinyl Session',
    venue: 'Nightjar Loft',
    location: 'Shoreditch',
    date: '2026-10-25T22:00:00',
    dateLabel: 'Sat 25 Oct',
    detailDateLabel: 'Sat 25 Oct 2026 · 22:00',
    time: '22:00',
    price: 42,
    seats: 21,
    image: '/assets/images/event_jazz_underground.jpg',
    imageAlt: 'Late-night jazz and vinyl session at the Velvet Room',
    keywords: 'jazz vinyl music',
    markerPosition: { top: '33%', left: '73%' },
    markerTone: 'blue',
  },
  {
    id: 6,
    code: 'EVT-2026-067',
    category: 'Sports',
    title: 'Thames Midnight 10K',
    venue: 'Peninsula Pier',
    location: 'Greenwich',
    date: '2026-11-01T21:00:00',
    dateLabel: 'Sat 01 Nov',
    detailDateLabel: 'Sat 01 Nov 2026 · 21:00',
    time: '21:00',
    price: 35,
    seats: 84,
    image: '/assets/images/event_night_marathon.jpg',
    imageAlt: 'Runners setting off along the Thames at night',
    keywords: 'running race fitness',
    markerPosition: { top: '72%', left: '82%' },
    markerTone: 'blue',
  },
]

export function getEventById(eventId: string | number): EventItem | undefined {
  const id = Number(eventId)
  if (!Number.isInteger(id)) return undefined

  return events.find((event) => event.id === id)
}
