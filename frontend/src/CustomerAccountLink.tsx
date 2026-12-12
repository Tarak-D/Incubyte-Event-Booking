import { CalendarDays, ChevronDown, LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from './api/client'
import { getCurrentUser, type CurrentUser } from './api/auth'
import { useAuth } from './auth/useAuth'
import './CustomerAccountLink.css'

interface CustomerAccountLinkProps {
  className: string
  variant?: 'default' | 'admin-workspace'
}

type AccountDetailsState =
  | { accessToken: string; status: 'loaded'; account: CurrentUser }
  | { accessToken: string; status: 'error'; message: string }

function CustomerAccountLink({ className, variant = 'default' }: CustomerAccountLinkProps) {
  const { session, signOut } = useAuth()
  const navigate = useNavigate()
  const menuId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const focusOnOpen = useRef<'first' | 'last' | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [accountDetails, setAccountDetails] = useState<AccountDetailsState | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const accessToken = session?.accessToken
  const currentAccountDetails = accountDetails?.accessToken === accessToken ? accountDetails : null

  useEffect(() => {
    if (!isOpen || !accessToken || currentAccountDetails) return

    let active = true
    getCurrentUser()
      .then((account) => {
        if (active) setAccountDetails({ accessToken, status: 'loaded', account })
      })
      .catch((error: unknown) => {
        if (active) {
          setAccountDetails({
            accessToken,
            status: 'error',
            message: getApiErrorMessage(error, 'Account details could not be loaded.'),
          })
        }
      })

    return () => { active = false }
  }, [accessToken, currentAccountDetails, isOpen, retryCount])

  useEffect(() => {
    if (!isOpen) return
    const position = focusOnOpen.current
    if (position) {
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
      items?.[position === 'first' ? 0 : items.length - 1]?.focus()
      focusOnOpen.current = null
    }

    function dismissOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }

    function dismissOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', dismissOnOutsidePointer)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOnOutsidePointer)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [isOpen])

  function openMenu(position: 'first' | 'last') {
    focusOnOpen.current = position
    setIsOpen(true)
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (isOpen) menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
      else openMenu('first')
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (isOpen) {
        const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
        items?.[items.length - 1]?.focus()
      } else {
        openMenu('last')
      }
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    if (!items.length) return

    const currentIndex = items.indexOf(document.activeElement as HTMLElement)
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? items.length - 1
        : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[nextIndex]?.focus()
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
      setIsOpen(false)
    }
  }

  function handleLogout() {
    setIsOpen(false)
    setAccountDetails(null)
    signOut()
    navigate('/sign-in', { replace: true })
  }

  function closeMenu() {
    setIsOpen(false)
  }

  if (!session) {
    return (
      <Link className={`customer-account-button ${className}`} to="/sign-in">
        <UserRound size={16} aria-hidden="true" />
        Sign In
      </Link>
    )
  }

  const profilePath = session.role === 'ADMIN' ? '/admin/settings' : '/profile'
  const profileLabel = variant === 'admin-workspace' ? 'Admin Profile / Settings' : 'My Profile'
  const adminHomeLabel = variant === 'admin-workspace' ? 'City Operations' : 'Admin Dashboard'
  const isLoadingAccount = currentAccountDetails === null

  return (
    <div className="customer-account-menu-container" ref={containerRef} onBlur={handleBlur}>
      <button
        ref={triggerRef}
        aria-controls={menuId}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`customer-account-button customer-account-trigger ${className}`}
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={handleTriggerKeyDown}
        type="button"
      >
        <UserRound size={16} aria-hidden="true" />
        Account
        <ChevronDown size={13} aria-hidden="true" />
      </button>

      <div
        ref={menuRef}
        aria-label="Account menu"
        className="customer-account-dropdown"
        hidden={!isOpen}
        id={menuId}
        onKeyDown={handleMenuKeyDown}
        role="menu"
      >
        <div className="customer-account-identity" role="group" aria-label="Signed-in account">
          {currentAccountDetails?.status === 'loaded' ? (
            <>
              <strong>{currentAccountDetails.account.name}</strong>
              <span>{currentAccountDetails.account.email}</span>
            </>
          ) : isLoadingAccount ? (
            <span role="status">Loading account details…</span>
          ) : (
            <>
              <span role="alert">{currentAccountDetails.message}</span>
              <button
                className="customer-account-menu-item"
                onClick={() => setRetryCount((count) => count + 1)}
                role="menuitem"
                type="button"
              >
                Retry account details
              </button>
            </>
          )}
        </div>

        <Link className="customer-account-menu-item" onClick={closeMenu} role="menuitem" to={profilePath}>
          <UserRound size={16} aria-hidden="true" />
          {profileLabel}
        </Link>
        {session.role === 'CUSTOMER' && (
          <Link className="customer-account-menu-item" onClick={closeMenu} role="menuitem" to="/my-bookings">
            <CalendarDays size={16} aria-hidden="true" />
            My Bookings
          </Link>
        )}
        {session.role === 'ADMIN' && (
          <Link className="customer-account-menu-item" onClick={closeMenu} role="menuitem" to="/admin">
            <LayoutDashboard size={16} aria-hidden="true" />
            {adminHomeLabel}
          </Link>
        )}
        <button className="customer-account-menu-item" onClick={handleLogout} role="menuitem" type="button">
          <LogOut size={16} aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  )
}

export default CustomerAccountLink
