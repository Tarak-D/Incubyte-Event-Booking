import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerAccountLink from './CustomerAccountLink'
import './CustomerArea.css'

interface CustomerAreaLayoutProps {
  activePage: 'bookings' | 'profile'
  children: ReactNode
}

function CustomerAreaLayout({ activePage, children }: CustomerAreaLayoutProps) {
  return (
    <div className="customer-area">
      <header className="customer-area-header">
        <div className="customer-area-header-inner">
          <Link className="customer-area-brand" to="/" aria-label="Eventra home">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
              <circle className="customer-area-brand-mark" cx="12" cy="12" r="2.5" />
            </svg>
            <span>EVENTRA</span>
          </Link>

          <nav className="customer-area-nav" aria-label="Primary navigation">
            <Link to="/#atlas">Discover</Link>
            <Link className={activePage === 'bookings' ? 'active' : ''} to="/my-bookings" aria-current={activePage === 'bookings' ? 'page' : undefined}>
              My Bookings
            </Link>
            <Link className={activePage === 'profile' ? 'active' : ''} to="/profile" aria-current={activePage === 'profile' ? 'page' : undefined}>
              Profile
            </Link>
          </nav>

          <div className="customer-area-actions">
            <CustomerAccountLink className="customer-area-signin" />
            <Link className="customer-area-explore" to="/#atlas">
              Explore Atlas <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="customer-area-main">{children}</main>

      <footer className="customer-area-footer">
        <div className="customer-area-footer-inner">
          <div className="customer-area-footer-brand">
            <span className="customer-area-footer-dot" />
            <span>EVENTRA</span>
            <p>Find your somewhere. Cinematic city discovery &amp; curated culture.</p>
          </div>
          <nav aria-label="Footer navigation">
            <Link to="/#atlas">Discover</Link>
            <Link to="/my-bookings">My Bookings</Link>
            <Link to="/profile">Profile</Link>
          </nav>
          <span className="customer-area-copyright">© 2026 EVENTRA. ALL RIGHTS RESERVED.</span>
        </div>
      </footer>
    </div>
  )
}

export default CustomerAreaLayout
