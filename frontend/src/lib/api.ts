export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json() as { detail?: unknown; message?: unknown }
      const detail = body.detail
      if (Array.isArray(detail)) {
        message = detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join(', ') || message
      } else if (typeof detail === 'string') {
        message = detail
      } else if (detail && typeof detail === 'object' && 'message' in detail && typeof detail.message === 'string') {
        message = detail.message
      } else if (typeof body.message === 'string') {
        message = body.message
      }
    } catch {
      // Keep the useful HTTP status when the server does not return JSON.
    }
    throw new Error(message)
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export function getArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const value = payload as Record<string, unknown>
    for (const key of ['items', 'results', 'data', 'employees', 'assets', 'subscriptions']) {
      if (Array.isArray(value[key])) return value[key] as T[]
    }
  }
  throw new Error('The server returned an unexpected list response.')
}

export function money(value: unknown): string {
  const amount = Number(value || 0)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

export function dateLabel(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export function payload<T extends object>(value: T): string {
  return JSON.stringify(value)
}

export type Employee = {
  id: number
  employee_id: string
  employee_name: string
  email: string
  department: string
  employment_status: 'Active' | 'Inactive'
  assets?: Asset[]
}

export type Asset = {
  id: number
  asset_code: string
  asset_name: string
  asset_category: string
  brand: string
  model: string
  serial_number: string
  purchase_date: string
  purchase_price: number
  warranty_expiry_date: string
  asset_status: string
  assigned_employee_id: number | null
  assigned_employee?: Employee | null
  notes?: string | null
  history?: { id: number; action: string; created_at: string; employee?: Employee | null }[]
}

export type Subscription = {
  id: number
  subscription_name: string
  service_provider: string
  subscription_category: string
  subscription_cost: number
  billing_cycle: string
  subscription_start_date: string
  next_renewal_date: string
  total_licenses: number
  used_licenses: number
  subscription_status: string
  auto_renewal: boolean
  notes?: string | null
  monthly_equivalent?: number
  annual_equivalent?: number
  license_utilization?: number
  unused_licenses?: number
  estimated_monthly_unused_cost?: number
  renewal_history?: { id: number; previous_renewal_date: string; new_renewal_date: string; cost: number }[]
}
