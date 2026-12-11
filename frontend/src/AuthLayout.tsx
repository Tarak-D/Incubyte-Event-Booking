import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import './Auth.css'

interface AuthLayoutProps {
  image: string
  imageAlt: string
  panelLabel: string
  eyebrow: string
  heading: ReactNode
  description: string
  headerAction: ReactNode
  children: ReactNode
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link className={`auth-brand${compact ? ' auth-brand-compact' : ''}`} to="/" aria-label="Eventra home">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
        {!compact && <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />}
        <circle className="auth-brand-mark" cx="12" cy="12" r="2.5" />
      </svg>
      <span>EVENTRA</span>
    </Link>
  )
}

function AuthLayout({
  image,
  imageAlt,
  panelLabel,
  eyebrow,
  heading,
  description,
  headerAction,
  children,
}: AuthLayoutProps) {
  return (
    <div className="auth-page">
      <aside className="auth-editorial" aria-label="Eventra introduction">
        <img className="auth-editorial-image" src={image} alt={imageAlt} />
        <div className="auth-editorial-scrim" />
        <div className="auth-editorial-top">
          <BrandMark />
          <span className="auth-mono auth-editorial-label">{panelLabel}</span>
        </div>
        <div className="auth-editorial-copy">
          <span className="auth-mono auth-eyebrow">{eyebrow}</span>
          <h2>{heading}</h2>
          <p>{description}</p>
        </div>
        <span className="auth-mono auth-editorial-footer">© 2026 EVENTRA · AFTERDARK ATLAS</span>
      </aside>

      <main className="auth-main">
        <header className="auth-topbar">
          <BrandMark compact />
          <Link className="auth-back-link" to="/#atlas">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Atlas</span>
          </Link>
          {headerAction}
        </header>

        <section className="auth-content">{children}</section>

        <span className="auth-mobile-footer auth-mono">© 2026 EVENTRA</span>
      </main>
    </div>
  )
}

export default AuthLayout
