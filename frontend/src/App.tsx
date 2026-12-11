import { useMemo, useState, type FormEvent } from 'react'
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
import { events } from './data/events'
import './App.css'

type PriceFilter = 'ALL' | 'UNDER_50' | '50_TO_100' | 'OVER_100'
type DateFilter = 'ALL' | 'THIS_WEEK' | 'THIS_MONTH'
type SortOrder = 'date' | 'price-asc' | 'seats-asc'

const listedEvents = events.slice(1)

const categories = [
  { label: 'All Events', value: 'ALL' },
  { label: 'Music', value: 'Music' },
  { label: 'Arts', value: 'Arts' },
  { label: 'Technology', value: 'Technology' },
  { label: 'Business', value: 'Business' },
  { label: 'Sports', value: 'Sports' },
  { label: 'Theatre', value: 'Theatre' },
] as const

const formatPrice = (price: number) => `$${price.toFixed(2)}`

function App() {
  const [selectedEventId, setSelectedEventId] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [activeCategory, setActiveCategory] = useState<string>('ALL')
  const [locationFilter, setLocationFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState<DateFilter>('ALL')
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('ALL')
  const [sortOrder, setSortOrder] = useState<SortOrder>('date')
  const [searchInput, setSearchInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events[0]

  const visibleEvents = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekEnd = new Date(startOfToday)
    weekEnd.setDate(weekEnd.getDate() + 7)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const normalizedSearch = searchTerm.toLocaleLowerCase()

    return listedEvents
      .filter((event) => {
        if (activeCategory !== 'ALL' && event.category !== activeCategory) return false
        if (locationFilter !== 'ALL' && event.location !== locationFilter) return false
        if (normalizedSearch) {
          const searchable = `${event.title} ${event.venue} ${event.location} ${event.category} ${event.keywords}`.toLocaleLowerCase()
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
  }, [activeCategory, dateFilter, locationFilter, priceFilter, searchTerm, sortOrder])

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchTerm(searchInput.trim())
  }

  function updateZoom(amount: number) {
    setZoom((currentZoom) => Math.min(1.4, Math.max(0.9, Number((currentZoom + amount).toFixed(2)))))
  }

  function selectHotspot(eventId: number) {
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
            <a className="sign-in-link" href="/sign-in">Sign In</a>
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
            <button className="hero-hotspot hotspot-one" type="button" onClick={() => selectHotspot(1)}>
              <span className="pulse-dot blue" />
              <span><b>01 · MUSIC DISTRICT</b><small>Barbican &amp; East · 12 tonight</small></span>
            </button>
            <button className="hero-hotspot hotspot-two" type="button" onClick={() => selectHotspot(2)}>
              <span className="pulse-dot ember" />
              <span><b>02 · ART QUARTER</b><small>Bankside Turbine · 8 galleries</small></span>
            </button>
            <div className="hero-statement">
              <h1>DISCOVER</h1>
              <p className="hero-kicker">YOUR CITY HAS MORE STORIES TO TELL.</p>
              <p className="hero-copy">Find the places, experiences and events worth showing up for.</p>
            </div>
            <button className="hero-hotspot hotspot-three" type="button" onClick={() => selectHotspot(3)}>
              <span className="pulse-dot coral" />
              <span><b>03 · CULTURE HUB</b><small>Southbank Riverfront · 6 stages</small></span>
            </button>
            <button className="hero-hotspot hotspot-four" type="button" onClick={() => selectHotspot(4)}>
              <span className="pulse-dot blue" />
              <span><b>04 · CITY ARENA</b><small>Greenwich Peninsula · 4 major</small></span>
            </button>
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
              <small>6 LIVE MARKERS</small>
            </div>

            <form className="search-form" onSubmit={submitSearch}>
              <label className="search-field">
                <span className="sr-only">Search events, venues, artists</span>
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search events, venues, artists..."
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </label>
              <button className="button button-primary" type="submit">Search</button>
            </form>

            <div className="coordinate-index">
              <span className="micro-label">ACTIVE COORDINATES</span>
              <div className="coordinate-grid">
                {events.slice(0, 4).map((event) => (
                  <button
                    aria-label={`Coordinate ${String(event.id).padStart(2, '0')}: ${event.category} · ${event.title}`}
                    className={`coordinate-card${selectedEventId === event.id ? ' selected' : ''}`}
                    key={event.id}
                    type="button"
                    onClick={() => setSelectedEventId(event.id)}
                  >
                    <span>{String(event.id).padStart(2, '0')} · {event.category === 'Technology' ? 'TECH' : event.category.toUpperCase()}</span>
                    <strong>{event.title}</strong>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="map-column">
            <div className="map-panel">
              <div
                className="map-canvas"
                style={{ transform: `scale(${zoom})` }}
              >
                <svg viewBox="0 0 800 540" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Interactive London event atlas map">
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
                  <g className="district-labels">
                    <text x="155" y="135">SOHO &amp; WEST END</text>
                    <text x="385" y="110">BARBICAN</text>
                    <text x="560" y="145">SHOREDITCH</text>
                    <text x="275" y="365">SOUTHBANK</text>
                    <text x="455" y="360">BANKSIDE</text>
                    <text x="615" y="445">GREENWICH</text>
                  </g>
                </svg>

                {events.map((event) => (
                  <button
                    aria-label={`Event ${String(event.id).padStart(2, '0')}: ${event.title}`}
                    aria-pressed={selectedEventId === event.id}
                    className={`map-marker ${event.markerTone}${selectedEventId === event.id ? ' active' : ''}`}
                    key={event.id}
                    onClick={() => setSelectedEventId(event.id)}
                    style={{ top: event.markerPosition.top, left: event.markerPosition.left }}
                    type="button"
                  >
                    {String(event.id).padStart(2, '0')}
                  </button>
                ))}
              </div>

              <div className="map-zoom-readout">
                ATLAS VIEW · ZOOM <output aria-label="Map zoom">{Math.round(zoom * 100)}%</output>
              </div>
              <div className="map-zoom-controls" aria-label="Map zoom controls">
                <button aria-label="Zoom in map" type="button" onClick={() => updateZoom(0.15)}><Plus size={17} /></button>
                <button aria-label="Zoom out map" type="button" onClick={() => updateZoom(-0.15)}><Minus size={17} /></button>
                <button aria-label="Reset map view" type="button" onClick={() => setZoom(1)}><LocateFixed size={17} /></button>
              </div>

              <article className="selected-event-preview" aria-label="Selected event preview">
                <div className="preview-topline">
                  <span>{String(selectedEvent.id).padStart(2, '0')} · {selectedEvent.code}</span>
                  <b>{selectedEvent.category}</b>
                </div>
                <h3>{selectedEvent.title}</h3>
                <p>{selectedEvent.venue} · {selectedEvent.dateLabel}, {selectedEvent.time}</p>
                <div className="preview-bottom">
                  <div><strong>{formatPrice(selectedEvent.price)}</strong><small>{selectedEvent.seats} seats left</small></div>
                  <Link className="button button-primary button-small" to={`/events/${selectedEvent.id}`}>Explore Event <ArrowRight size={15} /></Link>
                </div>
              </article>
              <span className="map-attribution">© OpenStreetMap contributors · Eventra Atlas</span>
            </div>
          </div>
        </section>

        <section className="culture-section page-width" id="categories">
          <div className="culture-heading">
            <h2>THE CULTURE INDEX</h2>
            <span className="micro-label">SELECT A DISCIPLINE TO FILTER</span>
          </div>
          <div className="category-tabs" role="tablist" aria-label="The Culture Index">
            {categories.map((category, index) => {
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

        <section className="featured-section page-width" id="featured">
          <article className="featured-card">
            <div className="featured-image">
              <img src="/assets/images/featured_symphony.jpg" alt={events[0].imageAlt} />
              <span className="featured-stamp">FEATURED DISCOVERY · EVT-2026-014</span>
            </div>
            <div className="featured-content">
              <div className="featured-meta"><span>MUSIC · ORCHESTRAL</span><b>18 SEATS LEFT</b></div>
              <h2>Nocturne Symphony: <em>Glass &amp; Brass</em></h2>
              <p>A late-night spatial performance pairing contemporary minimalist strings with architectural brass lighting inside Barbican's main brutalist hall.</p>
              <div className="featured-details">
                <div><span>DATE &amp; TIME</span><b>Sat 18 Oct · 20:00</b></div>
                <div><span>VENUE &amp; LOCATION</span><b>Barbican Hall, London</b></div>
              </div>
              <div className="featured-action">
                <div><span>STARTING PRICE</span><strong>$85.00</strong></div>
                <a className="button button-primary" href="#listings">Explore Event <ArrowRight size={17} /></a>
              </div>
            </div>
          </article>
        </section>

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
                  <option value="ALL">All London Districts</option>
                  <option value="Barbican">Barbican</option>
                  <option value="Bankside">Bankside</option>
                  <option value="Southbank">Southbank</option>
                  <option value="Soho">Soho</option>
                  <option value="Shoreditch">Shoreditch</option>
                  <option value="Greenwich">Greenwich</option>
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
                  <option value="UNDER_50">Under $50</option>
                  <option value="50_TO_100">$50 – $100</option>
                  <option value="OVER_100">$100+</option>
                </select>
              </label>
              <label>
                <span className="sr-only">Sort events</span>
                <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)}>
                  <option value="date">Sort: Soonest</option>
                  <option value="price-asc">Sort: Price Low–High</option>
                  <option value="seats-asc">Sort: Fewest Seats</option>
                </select>
              </label>
            </div>
          </div>

          {visibleEvents.length > 0 ? (
            <div className="events-grid">
              {visibleEvents.map((event, index) => (
                <article className={`event-card${index === 0 && activeCategory === 'ALL' && !searchTerm && locationFilter === 'ALL' ? ' event-card-wide' : ''}`} key={event.id}>
                  <div className="event-image">
                    <img src={event.image} alt={event.imageAlt} />
                    <span>{event.category}</span>
                  </div>
                  <div className="event-info">
                    <div className="event-code-row"><span>{event.code}</span><b className={event.seats <= 12 ? 'limited-seats' : ''}>{event.seats} SEATS LEFT</b></div>
                    <span className="event-date">{event.dateLabel.toUpperCase()} · {event.time}</span>
                    <h3>{event.title}</h3>
                    <p>{event.venue} · {event.location}, London</p>
                    <div className="event-card-footer">
                      <strong>{formatPrice(event.price)}</strong>
                      <Link to={`/events/${event.id}`}>View Event <ArrowRight size={14} /></Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <Search size={22} />
              <h3>No events match those filters.</h3>
              <p>Try a different search or clear one of your filters.</p>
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
                }}
              >
                Clear filters
              </button>
            </div>
          )}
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
