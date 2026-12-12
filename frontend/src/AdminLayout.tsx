import { useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  Grid2X2,
  LayoutDashboard,
  List,
  Menu,
  Settings2,
  Ticket,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerAccountLink from './CustomerAccountLink'
import './Admin.css'

interface AdminLayoutProps {
  activePage: 'dashboard' | 'events' | 'publish' | 'bookings' | 'seats' | 'settings'
  title: string
  headerAction?: ReactNode
  children: ReactNode
}

function AdminLayout({ activePage, title, headerAction, children }: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navigation = (
    <>
      <Link
        className={`admin-nav-link${activePage === 'dashboard' ? ' active' : ''}`}
        to="/admin"
        aria-current={activePage === 'dashboard' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
      >
        <LayoutDashboard size={17} aria-hidden="true" />
        <span>City Operations</span>
      </Link>
      <Link
        className={`admin-nav-link${activePage === 'events' ? ' active' : ''}`}
        to="/admin/events"
        aria-current={activePage === 'events' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
      >
        <List size={17} aria-hidden="true" />
        <span>Event Inventory</span>
      </Link>
      <Link
        className={`admin-nav-link${activePage === 'publish' ? ' active' : ''}`}
        to="/admin/events/new"
        aria-current={activePage === 'publish' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
      >
        <CalendarDays size={17} aria-hidden="true" />
        <span>Publish Event</span>
      </Link>
      <Link
        className={`admin-nav-link${activePage === 'bookings' ? ' active' : ''}`}
        to="/admin/bookings"
        aria-current={activePage === 'bookings' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
      >
        <Ticket size={17} aria-hidden="true" />
        <span>Booking Operations</span>
      </Link>
      <Link
        className={`admin-nav-link${activePage === 'seats' ? ' active' : ''}`}
        to="/admin/seats"
        aria-current={activePage === 'seats' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
      >
        <Grid2X2 size={17} aria-hidden="true" />
        <span>Seat Explorer</span>
      </Link>
      <Link
        className={`admin-nav-link${activePage === 'settings' ? ' active' : ''}`}
        to="/admin/settings"
        aria-current={activePage === 'settings' ? 'page' : undefined}
        onClick={() => setMobileMenuOpen(false)}
      >
        <Settings2 size={17} aria-hidden="true" />
        <span>Profile / Settings</span>
      </Link>
    </>
  )

  return (
    <div className="admin-app">
      <aside className="admin-sidebar" aria-label="City Pulse navigation">
        <div>
          <Link className="admin-brand" to="/admin" aria-label="Eventra City Pulse">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
              <circle className="admin-brand-mark" cx="12" cy="12" r="2.5" />
            </svg>
            <span><strong>EVENTRA</strong><small>CITY PULSE</small></span>
          </Link>
          <nav className="admin-sidebar-nav">{navigation}</nav>
        </div>

        <div className="admin-sidebar-footer">
          <p>Authenticated administrator workspace.</p>
          <Link to="/#atlas">
            Public Atlas <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <button
              className="admin-mobile-menu-button"
              type="button"
              aria-label={mobileMenuOpen ? 'Close admin menu' : 'Open admin menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
            <h1>{title}</h1>
            <span className="admin-topbar-location">EVENTRA ADMIN WORKSPACE</span>
          </div>
          <div className="admin-topbar-actions">
            {headerAction}
            <CustomerAccountLink className="admin-account-menu" variant="admin-workspace" />
            <span className="admin-preview-badge">AUTHENTICATED ADMIN</span>
          </div>
        </header>

        {mobileMenuOpen && (
          <nav className="admin-mobile-drawer" aria-label="Mobile City Pulse navigation">
            {navigation}
          </nav>
        )}

        <main className="admin-main">{children}</main>
      </div>
    </div>
  )
}

export default AdminLayout
