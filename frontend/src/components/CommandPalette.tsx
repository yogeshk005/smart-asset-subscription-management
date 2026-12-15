import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  CreditCard,
  HardDrive,
  LayoutDashboard,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { getArray, request, type Asset, type Employee, type Subscription } from '../lib/api'

type CommandItem = {
  id: string
  label: string
  sublabel?: string
  group: 'Navigation' | 'Quick Actions' | 'IT Assets' | 'Subscriptions' | 'Employees'
  to: string
  icon: typeof LayoutDashboard
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [assets, setAssets] = useState<Asset[]>([])
  const [subs, setSubs] = useState<Subscription[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])

  useEffect(() => {
    if (!open) return
    setQuery('')
    Promise.all([
      request<unknown>('/assets').then(getArray<Asset>).catch(() => []),
      request<unknown>('/subscriptions').then(getArray<Subscription>).catch(() => []),
      request<unknown>('/employees').then(getArray<Employee>).catch(() => []),
    ]).then(([a, s, e]) => {
      setAssets(a)
      setSubs(s)
      setEmployees(e)
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: 'nav-dash', label: 'Technology Overview', sublabel: 'Dashboard', group: 'Navigation', to: '/', icon: LayoutDashboard },
      { id: 'nav-emp', label: 'Employees', sublabel: 'Organization directory', group: 'Navigation', to: '/employees', icon: Users },
      { id: 'nav-ast', label: 'IT Assets', sublabel: 'Hardware inventory', group: 'Navigation', to: '/assets', icon: HardDrive },
      { id: 'nav-sub', label: 'Subscriptions', sublabel: 'Software & licenses', group: 'Navigation', to: '/subscriptions', icon: CreditCard },
      { id: 'act-ast', label: 'Register New IT Asset', group: 'Quick Actions', to: '/assets/new', icon: Plus },
      { id: 'act-sub', label: 'Add New Subscription', group: 'Quick Actions', to: '/subscriptions/new', icon: Plus },
    ]

    const assetItems: CommandItem[] = assets.slice(0, 20).map((a) => ({
      id: `ast-${a.id}`,
      label: a.asset_name,
      sublabel: `${a.asset_code} · ${a.asset_status}`,
      group: 'IT Assets',
      to: `/assets/${a.id}`,
      icon: HardDrive,
    }))

    const subItems: CommandItem[] = subs.slice(0, 20).map((s) => ({
      id: `sub-${s.id}`,
      label: s.subscription_name,
      sublabel: `${s.service_provider} · ${s.subscription_status}`,
      group: 'Subscriptions',
      to: `/subscriptions/${s.id}`,
      icon: CreditCard,
    }))

    const empItems: CommandItem[] = employees.slice(0, 20).map((e) => ({
      id: `emp-${e.id}`,
      label: e.employee_name,
      sublabel: `${e.employee_id} · ${e.department}`,
      group: 'Employees',
      to: '/employees',
      icon: Users,
    }))

    const all = [...base, ...assetItems, ...subItems, ...empItems]
    if (!query.trim()) return base
    const q = query.toLowerCase()
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.sublabel && item.sublabel.toLowerCase().includes(q)),
    ).slice(0, 12)
  }, [assets, subs, employees, query])

  const selectItem = (to: string) => {
    onClose()
    navigate(to)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cmd-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <motion.div
            className="cmd-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="cmd-input-wrap">
              <Search size={16} color="var(--text-muted)" />
              <input
                autoFocus
                placeholder="Search pages, assets, subscriptions, or employees…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <kbd className="cmd-kbd">ESC</kbd>
            </div>
            <div className="cmd-list">
              {items.length ? (
                items.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="cmd-item"
                      onClick={() => selectItem(item.to)}
                    >
                      <span className="cmd-item-left">
                        <Icon size={15} />
                        <span>
                          <strong>{item.label}</strong>
                          {item.sublabel && <small>{item.sublabel}</small>}
                        </span>
                      </span>
                      <span className="cmd-item-group">
                        {item.group}
                        <ArrowRight size={13} />
                      </span>
                    </button>
                  )
                })
              ) : (
                <div className="cmd-empty">No matching results found.</div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
