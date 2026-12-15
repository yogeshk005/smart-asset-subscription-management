import { type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AlertTriangle, Boxes, LoaderCircle, X } from 'lucide-react'

export type ToastMessage = { text: string; tone: 'success' | 'error' }

export function getError(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

export function getIstTodayLabel(): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date())
}

export function daysRemainingIst(dateStr?: string | null): number | null {
  if (!dateStr) return null
  const target = new Date(`${dateStr.slice(0, 10)}T00:00:00+05:30`)
  if (Number.isNaN(target.getTime())) return null
  const nowIstStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const todayIst = new Date(`${nowIstStr}T00:00:00+05:30`)
  return Math.round((target.getTime() - todayIst.getTime()) / (1000 * 60 * 60 * 24))
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'md' | 'sm'
}) {
  return (
    <button
      className={`button button-${variant} ${size === 'sm' ? 'button-sm' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  )
}

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="heading-actions">{action}</div>}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const slug = status.toLowerCase().replaceAll(' ', '-')
  return (
    <span className={`status-badge status-${slug}`}>
      <span className="status-dot" aria-hidden="true" />
      {status}
    </span>
  )
}

export function Loading({ label = 'Loading data…' }: { label?: string }) {
  return (
    <div className="panel loading-state" role="status" aria-live="polite">
      <LoaderCircle className="spinner" size={18} />
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div className="panel error-state" role="alert">
      <AlertTriangle size={22} color="var(--danger-text)" />
      <strong>Unable to load data</strong>
      <p>{error}</p>
      {retry && (
        <Button variant="secondary" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string
  text: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <Boxes size={22} color="var(--text-muted)" />
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  )
}

export function Fact({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="fact-item">
      <span className="fact-label">{label}</span>
      <span className={`fact-value ${mono ? 'mono' : ''}`}>{value}</span>
    </div>
  )
}

export function Field({
  name,
  label,
  type = 'text',
  required = false,
  defaultValue,
  placeholder,
  select = false,
  options = [],
  textarea = false,
  min,
  max,
  step,
}: {
  name: string
  label: string
  type?: string
  required?: boolean
  defaultValue?: string | number
  placeholder?: string
  select?: boolean
  options?: string[]
  textarea?: boolean
  min?: string
  max?: string
  step?: string
}) {
  return (
    <label className={`field ${textarea ? 'field-wide' : ''}`}>
      <span className="field-label">
        {label}
        {required && <span className="req"> *</span>}
      </span>
      {select ? (
        <select name={name} defaultValue={defaultValue ?? options[0]}>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : textarea ? (
        <textarea name={name} defaultValue={defaultValue} placeholder={placeholder} rows={3} />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
        />
      )}
    </label>
  )
}

export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button type="button" className="icon-button" onClick={close} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  )
}
