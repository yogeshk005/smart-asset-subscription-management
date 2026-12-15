import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Command,
  CreditCard,
  HardDrive,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { getIstTodayLabel } from './ui-primitives'
import { CommandPalette } from './CommandPalette'

function getBreadcrumbs(pathname: string): { label: string; to?: string }[] {
  if (pathname === '/') return [{ label: 'Overview', to: '/' }, { label: 'Technology Overview' }]
  if (pathname.startsWith('/employees')) return [{ label: 'People' }, { label: 'Employees' }]
  if (pathname === '/assets') return [{ label: 'Infrastructure' }, { label: 'IT Assets' }]
  if (pathname === '/assets/new') {
    return [
      { label: 'Infrastructure' },
      { label: 'IT Assets', to: '/assets' },
      { label: 'Register Asset' },
    ]
  }
  if (pathname.startsWith('/assets/')) {
    return [
      { label: 'Infrastructure' },
      { label: 'IT Assets', to: '/assets' },
      { label: 'Asset Details' },
    ]
  }
  if (pathname === '/subscriptions') return [{ label: 'Software' }, { label: 'Subscriptions' }]
  if (pathname === '/subscriptions/new') {
    return [
      { label: 'Software' },
      { label: 'Subscriptions', to: '/subscriptions' },
      { label: 'Add Subscription' },
    ]
  }
  if (pathname.startsWith('/subscriptions/')) {
    return [
      { label: 'Software' },
      { label: 'Subscriptions', to: '/subscriptions' },
      { label: 'Subscription Details' },
    ]
  }
  return [{ label: 'Workspace' }, { label: 'Not Found' }]
}

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'People',
    items: [{ to: '/employees', label: 'Employees', icon: Users, end: false }],
  },
  {
    label: 'Infrastructure',
    items: [{ to: '/assets', label: 'IT Assets', icon: HardDrive, end: false }],
  },
  {
    label: 'Software',
    items: [{ to: '/subscriptions', label: 'Subscriptions', icon: CreditCard, end: false }],
  },
]

export function Layout({ children }: { children: ReactNode }) {
  const [mobileMenu, setMobileMenu] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const location = useLocation()
  const crumbs = getBreadcrumbs(location.pathname)
  const istDate = getIstTodayLabel()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="app-shell">
      <motion.aside
        className={`sidebar-dark ${collapsed ? 'collapsed' : ''} ${mobileMenu ? 'sidebar-open' : ''}`}
        animate={{ width: collapsed ? 72 : 248 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="sidebar-dark-header">
          <Link className="brand" to="/" onClick={() => setMobileMenu(false)}>
            <span className="brand-mark-dark">
              <ShieldCheck size={17} strokeWidth={2.2} />
            </span>
            {!collapsed && (
              <span className="brand-text">
                <span className="brand-name-dark">PayAssured</span>
                <span className="brand-sub-dark">IT Operations</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            className="collapse-btn-dark"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              {!collapsed && <div className="nav-group-label-dark">{group.label}</div>}
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-item-dark ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileMenu(false)}
                    title={collapsed ? item.label : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="activeNavIndicator"
                            className="nav-active-bg"
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          />
                        )}
                        <Icon size={17} style={{ position: 'relative', zIndex: 1 }} />
                        {!collapsed && (
                          <span style={{ position: 'relative', zIndex: 1 }}>{item.label}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-dark-bottom">
          <div className="profile-row-dark">
            <span className="avatar-dark">OP</span>
            {!collapsed && (
              <div className="profile-info-dark">
                <strong>Operations Team</strong>
                <span>Workspace Admin</span>
              </div>
            )}
          </div>
        </div>
      </motion.aside>

      <AnimatePresence>
        {mobileMenu && (
          <motion.button
            type="button"
            className="mobile-scrim"
            aria-label="Close navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenu(false)}
          />
        )}
      </AnimatePresence>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-button"
              aria-label="Open navigation"
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              <Menu size={18} />
            </button>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              {crumbs.map((crumb, idx) => (
                <span key={crumb.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  {idx > 0 && <span className="breadcrumb-sep">/</span>}
                  {crumb.to ? (
                    <Link to={crumb.to}>{crumb.label}</Link>
                  ) : (
                    <span className={idx === crumbs.length - 1 ? 'breadcrumb-current' : ''}>
                      {crumb.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
          </div>
          <div className="topbar-right">
            <button
              type="button"
              className="cmd-trigger"
              onClick={() => setCmdOpen(true)}
              title="Open command palette (Ctrl+K)"
            >
              <Command size={13} />
              <span>Quick Jump</span>
              <kbd>⌘K</kbd>
            </button>
            <span className="ist-badge" title="Current date in IST">
              IST · {istDate}
            </span>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  )
}
