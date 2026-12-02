import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { version } from '../../package.json'
import { signOut, useSession } from '../auth/session'
import { roleLabels } from '../lib/user'
import type { User } from '../lib/user'
import Avatar from './Avatar'
import './AppShell.css'

// The app icon (a car carrying a rooftop LED screen) redrawn small enough for the sidebar.
function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="5" y="2" width="22" height="13" rx="2.5" fill="#12263a" />
      <rect x="7" y="4" width="18" height="9" rx="1.2" fill="#00c9e8" />
      <path d="M9 6.5h4v4H9zm5 0h4v4h-4zm5 0h4v4h-4zM11 15h2v3h-2zm8 0h2v3h-2z" fill="#12263a" />
      <path d="M3 26.5v-3.6c0-1.4 1-2.4 2.4-2.6l3-.4 3.1-3.3c.5-.5 1.1-.8 1.8-.8h6.6c.8 0 1.5.4 2 1l2.6 3.1 1.6.2c1.4.2 2.4 1.4 2.4 2.8v3.6z" fill="#12263a" />
      <path d="m10.4 20.2 2.4-2.6h3v2.6zm7.2-2.6h2.9l2.2 2.6h-5.1z" fill="#fff" />
      <rect x="4.6" y="22.6" width="3.2" height="1.4" rx=".7" fill="#00c9e8" />
      <circle cx="9.5" cy="26.5" r="3" fill="#12263a" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="22.5" cy="26.5" r="3" fill="#12263a" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return <Link to="/" className="sidebar-brand" onClick={onNavigate}><BrandMark />Camioane App</Link>
}

function SidebarContent({ user, canManage, onNavigate }: { user: User, canManage: boolean, onNavigate?: () => void }) {
  // Beside the avatar the email has little room, so a long one wraps before the @, not mid-word.
  const at = user.email.lastIndexOf('@')
  return (
    <>
      <nav className="sidebar-nav" aria-label="Navigare principală">
        <p className="sidebar-label">Spațiu de lucru</p>
        {canManage && (
          <Link to="/dashboard" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M3.5 16a8.5 8.5 0 0 1 17 0" />
              <path d="m12 16 4.5-4.5" />
              <path d="M4 20h16" />
            </svg>
            Panou de control
          </Link>
        )}
        {canManage && (
          <Link to="/campaign" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="m5 9 15-5v16L5 15V9ZM5 9H3v6h2m2 .67V21h4v-4" />
            </svg>
            Campanie
          </Link>
        )}
        {canManage && (
          <Link to="/routes" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="6" cy="6" r="3" />
              <circle cx="18" cy="18" r="3" />
              <path d="M9 6h7a4 4 0 0 1 0 8H8a4 4 0 0 0 0 8h4M6 9v3m12 0v3" />
            </svg>
            Planificator de trasee
          </Link>
        )}
        {canManage && (
          <Link to="/cars" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="m5 10 2-6h10l2 6M5 10h14a2 2 0 0 1 2 2v6H3v-6a2 2 0 0 1 2-2ZM5 18v3m14-3v3M6 14h2m8 0h2" />
            </svg>
            Mașini
          </Link>
        )}
        {canManage && (
          <Link to="/files" className="sidebar-link" onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
              <path d="M14 3v5h5M9 13h6m-6 4h4" />
            </svg>
            Fișiere
          </Link>
        )}
        {canManage && (
          <Link to="/screen" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <rect x="2" y="5" width="20" height="12" rx="1" />
              <path d="M10 5v12m5-12v12M8 21h8m-4-4v4" />
            </svg>
            Ecran camion
          </Link>
        )}
        {canManage && (
          <Link to="/simulator" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <rect x="2" y="6" width="20" height="12" rx="1" />
              <path d="M2 12h20M7 6v12m5-12v12m5-12v12" />
            </svg>
            Simulator ecran
          </Link>
        )}
        <Link to="/display" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="m10 7 5 3-5 3ZM8 21h8m-4-4v4" />
          </svg>
          Redare pe ecran
        </Link>
        {canManage && (
          <Link to="/credits" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <ellipse cx="12" cy="6" rx="7" ry="3" />
              <path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6" />
            </svg>
            Credite
          </Link>
        )}
        {canManage && (
          <Link to="/config-variables" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M4 7h4m4 0h8M4 17h8m4 0h4" />
              <circle cx="10" cy="7" r="2" />
              <circle cx="14" cy="17" r="2" />
            </svg>
            Variabile de configurare
          </Link>
        )}
        {canManage ? (
          <Link to="/users" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 21v-2a6 6 0 0 0-4-5.66" />
            </svg>
            Utilizatori
          </Link>
        ) : (
          <Link to="/access-denied" className="sidebar-link" activeOptions={{ exact: true }} onClick={onNavigate}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z" />
              <path d="M12 8v5m0 3h.01" />
            </svg>
            Acces la cont
          </Link>
        )}
      </nav>
      <div className="sidebar-account">
        <p className="sidebar-label">Autentificat ca</p>
        <div className="sidebar-identity">
          <Avatar user={user} size={40} />
          <div className="sidebar-identity-text">
            <p className="sidebar-email">{at > 0 ? <>{user.email.slice(0, at)}<wbr />{user.email.slice(at)}</> : user.email}</p>
            <p className="sidebar-role">{user.role === 'ADMIN' ? 'Administrator' : roleLabels[user.role]}</p>
          </div>
        </div>
        <Link to="/profile" className="sidebar-link sidebar-profile" activeOptions={{ exact: true }} onClick={onNavigate}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21v-1a8 8 0 0 1 16 0v1" />
          </svg>
          Profil
        </Link>
        <button className="sidebar-signout" type="button" onClick={() => signOut()}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5M21 12H9" />
          </svg>
          Deconectare
        </button>
        <p className="sidebar-version">Versiune {version}</p>
      </div>
    </>
  )
}

export default function AppShell({ children, user, canManage = false }: { children: ReactNode, user?: User, canManage?: boolean }) {
  const notice = useSession((state) => state.notice)
  const mobileNavigation = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)')
    function closeOnDesktop() {
      if (desktop.matches) mobileNavigation.current?.close()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  if (!user) return (
    <main className="users-page">
      <p className="product-name">Camioane App</p>
      {notice && <p className="storage-notice" role="alert">{notice}</p>}
      {children}
    </main>
  )

  function closeNavigation() {
    mobileNavigation.current?.close()
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Sari la conținut</a>
      <aside className="app-sidebar" aria-label="Bară laterală">
        <Brand />
        <SidebarContent user={user} canManage={canManage} />
      </aside>
      <header className="mobile-header">
        <Brand />
        <button className="navigation-toggle" type="button" aria-label="Deschide navigarea"
          aria-haspopup="dialog" aria-controls="mobile-navigation"
          onClick={() => mobileNavigation.current?.showModal()}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </header>
      <dialog ref={mobileNavigation} id="mobile-navigation" className="mobile-navigation" aria-label="Navigare"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          const bounds = event.currentTarget.getBoundingClientRect()
          if (event.clientX < bounds.left || event.clientX > bounds.right
            || event.clientY < bounds.top || event.clientY > bounds.bottom) closeNavigation()
        }}>
        <div className="mobile-navigation-heading">
          <Brand onNavigate={closeNavigation} />
          <button className="navigation-toggle" type="button" aria-label="Închide navigarea" onClick={closeNavigation}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="m6 6 12 12M6 18 18 6" />
            </svg>
          </button>
        </div>
        <SidebarContent user={user} canManage={canManage} onNavigate={closeNavigation} />
      </dialog>
      <main className="app-main" id="main-content" tabIndex={-1}>
        <div className="app-content">
          {notice && <p className="storage-notice" role="alert">{notice}</p>}
          {children}
        </div>
      </main>
    </div>
  )
}
