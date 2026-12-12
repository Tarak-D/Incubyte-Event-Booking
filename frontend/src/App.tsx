import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from './api/client'
import { listEvents, searchEvents, type ApiEvent } from './api/events'
import CustomerAccountLink from './CustomerAccountLink'
import { formatCurrency } from './utils/currency'
import './App.css'

type PriceFilter = 'ALL' | 'UNDER_50' | '50_TO_100' | 'OVER_100'
type DateFilter = 'ALL' | 'THIS_WEEK' | 'THIS_MONTH'
type SortOrder = 'date' | 'price-asc' | 'seats-asc'
type DiscoveryEvent = {
  id: string
  code: string
  category: string
  title: string
  venue: string
  date: string
  dateLabel: string
  time: string
  price: number
  seats: number
  image: string
  imageAlt: string
  markerTone: 'blue' | 'coral'
}

const imageForCategory: Record<string, string> = {
  arts: '/assets/images/event_art_pavilion.jpg',
  music: '/assets/images/featured_symphony.jpg',
  sports: '/assets/images/event_night_marathon.jpg',
  technology: '/assets/images/event_tech_summit.jpg',
  conference: '/assets/images/event_tech_summit.jpg',
  theatre: '/assets/images/event_theatre_stage.jpg',
}

const titleCase = (value: string) => value.replace(/\b\w/g, (letter) => letter.toUpperCase())

function toDiscoveryEvent(event: ApiEvent): DiscoveryEvent {
  const date = new Date(event.event_datetime)
  const category = titleCase(event.category)
  const image = imageForCategory[event.category.toLowerCase()] ?? '/assets/images/hero_aerial_city.jpg'
  return {
    id: event.id,
    code: event.event_code,
    category,
    title: event.name,
    venue: event.venue,
    date: event.event_datetime,
    dateLabel: date.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }),
    time: date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }),
    price: Number(event.ticket_price),
    seats: event.available_seats,
    image,
    imageAlt: `${event.name} at ${event.venue}`,
    markerTone: event.category.toLowerCase() === 'arts' ? 'coral' : 'blue',
  }
}

function App() {
  const [events, setEvents] = useState<DiscoveryEvent[]>([])
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [activeCategory, setActiveCategory] = useState<string>('ALL')
  const [locationFilter, setLocationFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState<DateFilter>('ALL')
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('ALL')
  const [sortOrder, setSortOrder] = useState<SortOrder>('date')
  const [searchInput, setSearchInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  const loadEvents = useCallback(async (query?: string) => {
    try {
      const results = query
        ? (await Promise.all([
            searchEvents({ name: query }),
            searchEvents({ venue: query }),
            searchEvents({ category: query }),
          ])).flat()
        : await listEvents()
      const uniqueResults = Array.from(new Map(results.map((event) => [event.id, event])).values())
      const mapped = uniqueResults.map(toDiscoveryEvent)
      setEvents(mapped)
      setSelectedEventId((current) => mapped.some((event) => event.id === current) ? current : mapped[0]?.id ?? null)
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Events could not be loaded. Please try again.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listEvents()
      .then((results) => {
        if (!active) return
        const mapped = results.map(toDiscoveryEvent)
        setEvents(mapped)
        setSelectedEventId(mapped[0]?.id ?? null)
      })
      .catch((error: unknown) => {
        if (active) setApiError(getApiErrorMessage(error, 'Events could not be loaded. Please try again.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => { active = false }
  }, [])

  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events[0]
  const categories = useMemo(
    () => [...new Set(events.map((event) => event.category))].sort(),
    [events],
  )
  const locations = useMemo(
    () => [...new Set(events.map((event) => event.venue))].sort(),
    [events],
  )

  const visibleEvents = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekEnd = new Date(startOfToday)
    weekEnd.setDate(weekEnd.getDate() + 7)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const normalizedSearch = searchTerm.toLocaleLowerCase()

    return events
      .filter((event) => {
        if (activeCategory !== 'ALL' && event.category !== activeCategory) return false
        if (locationFilter !== 'ALL' && event.venue !== locationFilter) return false
        if (normalizedSearch) {
          const searchable = `${event.title} ${event.venue} ${event.category}`.toLocaleLowerCase()
          if (!searchable.includes(normalizedSearch)) return false
        }

        if (priceFilter === 'UNDER_50' && event.price >= 50) return false
        if (priceFilter === '50_TO_100' && (event.price < 50 || event.price > 100)) return false
        if (priceFilter === 'OVER_100' && event.price <= 100) return false

        const eventDate = new Date(event.date)
        if (dateFilter === 'THIS_WEEK' && (eventDate < startOfToday || eventDate >= weekEnd)) return false
        if (dateFilter === 'THIS_MONTH' && (eventDate < startOfToday || eventDate >= monthEnd)) return false

        return true
      })
      .sort((first, second) => {
        if (sortOrder === 'price-asc') return first.price - second.price
        if (sortOrder === 'seats-asc') return first.seats - second.seats
        return new Date(first.date).getTime() - new Date(second.date).getTime()
      })
  }, [activeCategory, dateFilter, events, locationFilter, priceFilter, searchTerm, sortOrder])

  async function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = searchInput.trim()
    setSearchTerm(query)
    setApiError('')
    setIsLoading(true)
    await loadEvents(query || undefined)
  }

  function updateZoom(amount: number) {
    setZoom((currentZoom) => Math.min(1.4, Math.max(0.9, Number((currentZoom + amount).toFixed(2)))))
  }

  function selectHotspot(eventId: string) {
    setSelectedEventId(eventId)
    document.getElementById('atlas')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="eventra">
      <header className="top-nav">
        <div className="nav-inner">
          <a className="brand" href="#hero" aria-label="Eventra home">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
              <circle className="brand-mark" cx="12" cy="12" r="2.5" />
            </svg>
            <span>EVENTRA</span>
          </a>

          <nav className="primary-nav" aria-label="Primary navigation">
            <a className="active" href="#atlas">Discover</a>
            <a href="/my-bookings">My Bookings</a>
            <a href="/profile">Profile</a>
          </nav>

          <div className="nav-actions">
            <CustomerAccountLink className="sign-in-link" />
            <a className="button button-light button-small" href="#atlas">Explore Atlas</a>
          </div>
        </div>
      </header>

      <main>
        <section className="city-hero" id="hero">
          <img
            className="hero-image"
            src="/assets/images/hero_aerial_city.jpg"
            alt="Aerial night view of illuminated city boulevards and architectural districts"
          />
          <div className="hero-scrim" />
          <svg className="hero-connections" viewBox="0 0 1280 760" preserveAspectRatio="none" aria-hidden="true">
            <line x1="250" y1="220" x2="960" y2="195" />
            <line x1="960" y1="195" x2="910" y2="520" />
            <line x1="250" y1="220" x2="290" y2="510" />
            <line className="blue-line" x1="290" y1="510" x2="910" y2="520" />
          </svg>

          <div className="hero-context page-width">
            <span><i />51.5072° N, 0.1276° W · LONDON EDITION</span>
            <a href="#atlas" className="outline-link">EXPLORE <ArrowDownRight size={15} /></a>
          </div>

          <div className="hero-content page-width">
            {events.slice(0, 4).map((event, index) => (
              <button
                className={`hero-hotspot hotspot-${['one', 'two', 'three', 'four'][index]}`}
                key={event.id}
                type="button"
                onClick={() => selectHotspot(event.id)}
              >
                <span className={`pulse-dot ${event.markerTone}`} />
                <span>
                  <b>{String(index + 1).padStart(2, '0')} · {event.category.toUpperCase()}</b>
                  <small>{event.title} · {event.venue}</small>
                </span>
              </button>
            ))}
            <div className="hero-statement">
              <h1>DISCOVER</h1>
              <p className="hero-kicker">YOUR CITY HAS MORE STORIES TO TELL.</p>
              <p className="hero-copy">Find the places, experiences and events worth showing up for.</p>
            </div>
          </div>

          <div className="hero-bottom page-width">
            <span>CURATED URBAN CARTOGRAPHY</span>
            <a href="#atlas">SCROLL TO EXPLORE ↓</a>
          </div>
        </section>

        <section className="atlas-section page-width" id="atlas">
          <div className="atlas-intro">
            <div className="section-heading">
              <span className="eyebrow">AN ATLAS FOR THE CURIOUS.</span>
              <h2>Find your <em>somewhere.</em></h2>
              <p>A living guide to the things worth showing up for. Discover what moves your city.</p>
            </div>

            <div className="location-strip">
              <MapPin size={17} aria-hidden="true" />
              <span>LONDON, UNITED KINGDOM</span>
              <small>{events.length} UPCOMING EVENTS</small>
            </div>

            <form className="search-form" onSubmit={submitSearch}>
              <label className="search-field">
                <span className="sr-only">Search events, venues, categories</span>
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search event names, venues, or categories..."
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </label>
              <button className="button button-primary" type="submit">Search</button>
            </form>

            <div className="coordinate-index">
              <span className="micro-label">ACTIVE COORDINATES</span>
              <div className="coordinate-grid">
                {events.slice(0, 4).map((event, index) => (
                  <button
                    aria-label={`Select event ${event.title}`}
                    className={`coordinate-card${selectedEventId === event.id ? ' selected' : ''}`}
                    key={event.id}
                    type="button"
                    onClick={() => setSelectedEventId(event.id)}
                  >
                    <span>{String(index + 1).padStart(2, '0')} · {event.category.toUpperCase()}</span>
                    <strong>{event.title}</strong>
                  </button>
                ))}
                {events.length === 0 && <p>No upcoming events are currently listed.</p>}
              </div>
            </div>
          </div>

          <div className="map-column">
            <div className="map-panel">
              <div
                className="map-canvas"
                style={{ transform: `scale(${zoom})` }}
              >
                <svg viewBox="0 0 800 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <rect width="800" height="540" fill="#10131d" />
                  <g className="map-grid">
                    <path d="M0 90h800M0 180h800M0 270h800M0 360h800M0 450h800M120 0v540M240 0v540M360 0v540M480 0v540M600 0v540M720 0v540" />
                  </g>
                  <g className="map-roads">
                    <path d="M40 480 280 280 480 240 760 110M160 40l100 200 80 260M520 30l-30 230 120 250M80 170l340-20 320 60" />
                  </g>
                  <path className="thames" d="M-20 340C120 320 210 285 330 315s220-45 350-15c60 15 100 30 140 25" />
                  <path className="thames-edge" d="M-20 340C120 320 210 285 330 315s220-45 350-15c60 15 100 30 140 25" />
                  <g className="map-routes">
                    <path d="m410 150 60 160-160-15-90-100m190-45 180 35m-180 125 190 85" />
                  </g>
                </svg>
                <div className="map-unavailable-note">ILLUSTRATIVE ATLAS · VENUE COORDINATES NOT AVAILABLE</div>
              </div>

              <div className="map-zoom-readout">
                ATLAS VIEW · ZOOM <output aria-label="Map zoom">{Math.round(zoom * 100)}%</output>
              </div>
              <div className="map-zoom-controls" aria-label="Map zoom controls">
                <button aria-label="Zoom in map" type="button" onClick={() => updateZoom(0.15)}><Plus size={17} /></button>
                <button aria-label="Zoom out map" type="button" onClick={() => updateZoom(-0.15)}><Minus size={17} /></button>
                <button aria-label="Reset map view" type="button" onClick={() => setZoom(1)}><LocateFixed size={17} /></button>
              </div>

              {selectedEvent ? (
                <article className="selected-event-preview" aria-label="Selected event preview">
                  <div className="preview-topline">
                    <span>{selectedEvent.code}</span>
                    <b>{selectedEvent.category}</b>
                  </div>
                  <h3>{selectedEvent.title}</h3>
                  <p>{selectedEvent.venue} · {selectedEvent.dateLabel}, {selectedEvent.time}</p>
                  <div className="preview-bottom">
                    <div><strong>{formatCurrency(selectedEvent.price)}</strong><small>{selectedEvent.seats} seats available</small></div>
                    <Link className="button button-primary button-small" to={`/events/${selectedEvent.id}`}>Explore Event <ArrowRight size={15} /></Link>
                  </div>
                </article>
              ) : (
                <article className="selected-event-preview" aria-label="Selected event preview">
                  <h3>Event details unavailable</h3>
                  <p>Upcoming events from the Eventra API will appear here.</p>
                </article>
              )}
              <span className="map-attribution">Illustrative atlas view · venue coordinates not available</span>
            </div>
          </div>
        </section>

        <section className="culture-section page-width" id="categories">
          <div className="culture-heading">
            <h2>THE CULTURE INDEX</h2>
            <span className="micro-label">SELECT A DISCIPLINE TO FILTER</span>
          </div>
          <div className="category-tabs" role="tablist" aria-label="The Culture Index">
            {[{ label: 'All Events', value: 'ALL' }, ...categories.map((value) => ({ label: value, value }))].map((category, index) => {
              const isSelected = activeCategory === category.value
              return (
                <button
                  aria-selected={isSelected}
                  className={`category-tab${isSelected ? ' selected' : ''}`}
                  key={category.value}
                  onClick={() => setActiveCategory(category.value)}
                  role="tab"
                  type="button"
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <b>{category.label}</b>
                  {isSelected ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
                </button>
              )
            })}
          </div>
        </section>

        {selectedEvent && (
          <section className="featured-section page-width" id="featured">
            <article className="featured-card">
              <div className="featured-image">
                <img src={selectedEvent.image} alt={selectedEvent.imageAlt} />
                <span className="featured-stamp">EVENTRA DISCOVERY · {selectedEvent.code}</span>
              </div>
              <div className="featured-content">
                <div className="featured-meta">
                  <span>{selectedEvent.category.toUpperCase()}</span>
                  <b>{selectedEvent.seats} SEATS AVAILABLE</b>
                </div>
                <h2>{selectedEvent.title}</h2>
                <p>Discover this upcoming Eventra experience and its live ticket availability.</p>
                <div className="featured-details">
                  <div><span>DATE &amp; TIME</span><b>{selectedEvent.dateLabel} · {selectedEvent.time}</b></div>
                  <div><span>VENUE</span><b>{selectedEvent.venue}</b></div>
                </div>
                <div className="featured-action">
                  <div><span>TICKET PRICE</span><strong>{formatCurrency(selectedEvent.price)}</strong></div>
                  <Link className="button button-primary" to={`/events/${selectedEvent.id}`}>Explore Event <ArrowRight size={17} /></Link>
                </div>
              </div>
            </article>
          </section>
        )}

        <section className="listings-section page-width" id="listings">
          <div className="listings-header">
            <div>
              <h2>GOOD THINGS ARE HAPPENING.</h2>
              <p>Find a reason to get out there. <span>({visibleEvents.length} EVENT{visibleEvents.length === 1 ? '' : 'S'})</span></p>
            </div>
            <div className="filter-controls">
              <label>
                <span className="sr-only">Filter by location</span>
                <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}>
                  <option value="ALL">All Venues</option>
                  {locations.map((location) => <option value={location} key={location}>{location}</option>)}
                </select>
              </label>
              <label>
                <span className="sr-only">Filter by date</span>
                <select value={dateFilter} onChange={(event) => setDateFilter(event.target.value as DateFilter)}>
                  <option value="ALL">Any Date</option>
                  <option value="THIS_WEEK">This Week</option>
                  <option value="THIS_MONTH">This Month</option>
                </select>
              </label>
              <label>
                <span className="sr-only">Filter by price</span>
                <select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value as PriceFilter)}>
                  <option value="ALL">Any Price</option>
                  <option value="UNDER_50">Under ₹50</option>
                  <option value="50_TO_100">₹50 – ₹100</option>
                  <option value="OVER_100">₹100+</option>
                </select>
              </label>
              <label>
                <span className="sr-only">Sort events</span>
                <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)}>
                  <option value="date">Sort: Soonest</option>
                  <option value="price-asc">Sort: Price Low–High</option>
                  <option value="seats-asc">Sort: Most Available Seats</option>
                </select>
              </label>
            </div>
          </div>

          {apiError && (
            <div className="empty-results" role="alert">
              <h3>Events could not be loaded.</h3>
              <p>{apiError}</p>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setApiError('')
                  setIsLoading(true)
                  void loadEvents(searchTerm || undefined)
                }}
              >
                Retry
              </button>
            </div>
          )}
          {isLoading ? (
            <div className="empty-results" role="status">Loading upcoming events…</div>
          ) : !apiError && visibleEvents.length > 0 ? (
            <div className="events-grid">
              {visibleEvents.map((event, index) => (
                <article className={`event-card${index === 0 && activeCategory === 'ALL' && !searchTerm && locationFilter === 'ALL' ? ' event-card-wide' : ''}`} key={event.id}>
                  <div className="event-image">
                    <img src={event.image} alt={event.imageAlt} />
                    <span>{event.category}</span>
                  </div>
                  <div className="event-info">
                    <div className="event-code-row"><span>{event.code}</span><b className={event.seats <= 12 ? 'limited-seats' : ''}>{event.seats} SEATS AVAILABLE</b></div>
                    <span className="event-date">{event.dateLabel.toUpperCase()} · {event.time}</span>
                    <h3>{event.title}</h3>
                    <p>{event.venue}</p>
                    <div className="event-card-footer">
                      <strong>{formatCurrency(event.price)}</strong>
                      <Link to={`/events/${event.id}`}>View Event <ArrowRight size={14} /></Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : !apiError ? (
            <div className="empty-results">
              <Search size={22} />
              <h3>{events.length === 0 && !searchTerm ? 'No upcoming events yet.' : 'No events match those filters.'}</h3>
              <p>
                {events.length === 0 && !searchTerm
                  ? 'Newly published events will appear here.'
                  : 'Try a different search or clear one of your filters.'}
              </p>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setActiveCategory('ALL')
                  setLocationFilter('ALL')
                  setDateFilter('ALL')
                  setPriceFilter('ALL')
                  setSearchInput('')
                  setSearchTerm('')
                  setSortOrder('date')
                  setApiError('')
                  setIsLoading(true)
                  void loadEvents()
                }}
              >
                Clear filters
              </button>
            </div>
          ) : null}
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner page-width">
          <div className="footer-brand">
            <a className="brand" href="#hero"><i /> <span>EVENTRA</span></a>
            <p>Find your somewhere. Cinematic city discovery &amp; curated culture.</p>
          </div>
          <nav aria-label="Footer navigation">
            <a href="#atlas">Discover</a>
            <a href="/my-bookings">My Bookings</a>
            <a href="/profile">Profile</a>
          </nav>
          <span className="copyright">© 2026 EVENTRA. ALL RIGHTS RESERVED.</span>
        </div>
      </footer>
    </div>
  )
}

export default App
