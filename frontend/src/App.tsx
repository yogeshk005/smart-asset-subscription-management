import { useEffect, useState } from 'react'
import './App.css'
import { Link, Route, Routes, useLocation } from 'react-router'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { AlertTriangle, Check, Search, X } from 'lucide-react'
import { Layout } from './components/Layout'
import { PageTransition } from './components/motion'
import { type ToastMessage } from './components/ui-primitives'
import { Dashboard } from './pages/Dashboard'
import { Employees } from './pages/Employees'
import { AssetDetail, AssetEditor, Assets } from './pages/Assets'
import { SubscriptionDetail, SubscriptionEditor, Subscriptions } from './pages/Subscriptions'

function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])
  return {
    toast,
    notify: (text: string, tone: ToastMessage['tone'] = 'success') => setToast({ text, tone }),
    dismiss: () => setToast(null),
  }
}

function NotFound() {
  return (
    <div className="panel empty-state">
      <Search size={24} color="var(--text-muted)" />
      <strong>Page not found</strong>
      <p>The page you requested does not exist or may have been moved.</p>
      <Link className="button button-primary" to="/">
        Return to Dashboard
      </Link>
    </div>
  )
}

function App() {
  const { toast, notify, dismiss } = useToast()
  const location = useLocation()

  return (
    <MotionConfig reducedMotion="user">
      <Layout>
        <PageTransition routeKey={location.pathname}>
          <Routes location={location}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/employees" element={<Employees notify={notify} />} />
            <Route path="/assets" element={<Assets />} />
            <Route path="/assets/new" element={<AssetEditor notify={notify} />} />
            <Route path="/assets/:id" element={<AssetDetail notify={notify} />} />
            <Route path="/subscriptions" element={<Subscriptions />} />
            <Route path="/subscriptions/new" element={<SubscriptionEditor notify={notify} />} />
            <Route path="/subscriptions/:id" element={<SubscriptionDetail notify={notify} />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </PageTransition>

        <AnimatePresence>
          {toast && (
            <motion.div
              className={`toast ${toast.tone}`}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
            >
              {toast.tone === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
              <span>{toast.text}</span>
              <button type="button" onClick={dismiss} aria-label="Dismiss notification">
                <X size={15} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </Layout>
    </MotionConfig>
  )
}

export default App
