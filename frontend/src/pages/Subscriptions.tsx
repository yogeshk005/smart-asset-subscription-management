import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AlertTriangle, ArrowLeft, LoaderCircle, Plus, RefreshCw, Search } from 'lucide-react'
import { dateLabel, getArray, money, payload, request, type Subscription } from '../lib/api'
import {
  Button,
  EmptyState,
  ErrorState,
  Fact,
  Field,
  Loading,
  PageHeading,
  StatusBadge,
  daysRemainingIst,
  getError,
  type ToastMessage,
} from '../components/ui-primitives'
import { AnimatedModal, TableSkeleton } from '../components/motion'

const SUB_CATEGORIES = [
  'Productivity Software',
  'Cloud Infrastructure',
  'Artificial Intelligence',
  'Developer Tools',
  'Security',
  'Domain and Hosting',
  'Communication',
  'Other',
]
const CYCLES = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly']
const SUB_STATUSES = ['Active', 'Expired', 'Cancelled']

function calcMonthly(sub: Subscription): number {
  const divisor = { Monthly: 1, Quarterly: 3, 'Half-Yearly': 6, Yearly: 12 }[sub.billing_cycle] || 1
  return Number(sub.monthly_equivalent ?? Number(sub.subscription_cost) / divisor)
}

export function Subscriptions() {
  const navigate = useNavigate()
  const [data, setData] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [cycle, setCycle] = useState('All billing cycles')
  const [category, setCategory] = useState('All categories')
  const [sort, setSort] = useState('next_renewal_date')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setData(getArray<Subscription>(await request('/subscriptions')))
    } catch (reason) {
      setError(getError(reason))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const visible = useMemo(() => {
    return data
      .filter(
        (s) =>
          `${s.subscription_name} ${s.service_provider} ${s.subscription_category}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (status === 'All statuses' || s.subscription_status === status) &&
          (cycle === 'All billing cycles' || s.billing_cycle === cycle) &&
          (category === 'All categories' || s.subscription_category === category),
      )
      .sort((a, b) =>
        sort === 'subscription_cost'
          ? Number(b.subscription_cost) - Number(a.subscription_cost)
          : String(a.next_renewal_date).localeCompare(String(b.next_renewal_date)),
      )
  }, [data, search, status, cycle, category, sort])

  return (
    <>
      <PageHeading
        title="Subscriptions"
        description="Monitor software costs, renewal schedules, and license utilization."
        action={
          <Link className="button button-primary" to="/subscriptions/new">
            <Plus size={16} />
            Add Subscription
          </Link>
        }
      />

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search subscription or provider"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search subscriptions"
          />
        </div>
        <select
          className="filter-select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
        >
          <option>All statuses</option>
          {SUB_STATUSES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={cycle}
          onChange={(e) => setCycle(e.target.value)}
          aria-label="Filter by billing cycle"
        >
          <option>All billing cycles</option>
          {CYCLES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option>All categories</option>
          {SUB_CATEGORIES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort subscriptions"
        >
          <option value="next_renewal_date">Sort: Next renewal</option>
          <option value="subscription_cost">Sort: Highest cost</option>
        </select>
        <span className="results-count">{visible.length} subscriptions</span>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={8} />
      ) : error ? (
        <ErrorState error={error} retry={() => void load()} />
      ) : (
        <section className="panel">
          {visible.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Subscription</th>
                    <th>Category</th>
                    <th>Cost / Cycle</th>
                    <th>Monthly Equiv.</th>
                    <th>License Utilization</th>
                    <th>Next Renewal</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((sub) => {
                    const utilization = Number(
                      sub.license_utilization ??
                        (sub.total_licenses ? (sub.used_licenses / sub.total_licenses) * 100 : 0),
                    )
                    const monthly = calcMonthly(sub)
                    const days = daysRemainingIst(sub.next_renewal_date)
                    const isLowUtil = utilization < 50

                    return (
                      <tr
                        key={sub.id}
                        className="clickable-row"
                        onClick={() => navigate(`/subscriptions/${sub.id}`)}
                      >
                        <td>
                          <span className="cell-primary">{sub.subscription_name}</span>
                          <span className="cell-secondary">{sub.service_provider}</span>
                        </td>
                        <td>{sub.subscription_category}</td>
                        <td className="mono">
                          {money(sub.subscription_cost)}{' '}
                          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                            / {sub.billing_cycle}
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {money(monthly)}
                        </td>
                        <td>
                          <div className="util-cell">
                            <div className="util-header">
                              <span>
                                {sub.used_licenses}/{sub.total_licenses}
                              </span>
                              <span>{Math.round(utilization)}%</span>
                            </div>
                            <div className="util-track">
                              <div
                                className={`util-fill ${isLowUtil ? 'low' : ''}`}
                                style={{ width: `${Math.min(100, utilization)}%` }}
                              />
                            </div>
                            {isLowUtil && <span className="util-warn">Low utilization</span>}
                          </div>
                        </td>
                        <td>
                          <span className="mono" style={{ fontSize: 13 }}>
                            {dateLabel(sub.next_renewal_date)}
                          </span>
                          {sub.subscription_status === 'Active' &&
                            days !== null &&
                            days >= 0 &&
                            days <= 30 && (
                              <span
                                className="cell-secondary"
                                style={{ color: 'var(--warning-text)', fontWeight: 500 }}
                              >
                                {days === 0 ? 'Due today' : `In ${days} days`}
                              </span>
                            )}
                        </td>
                        <td>
                          <StatusBadge status={sub.subscription_status} />
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <Link className="row-action" to={`/subscriptions/${sub.id}`}>
                            View
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title={
                search ||
                status !== 'All statuses' ||
                cycle !== 'All billing cycles' ||
                category !== 'All categories'
                  ? 'No matching subscriptions'
                  : 'No subscriptions registered'
              }
              text="Try adjusting your filters or add a new software subscription."
              action={
                <Link className="button button-primary" to="/subscriptions/new">
                  <Plus size={15} />
                  Add Subscription
                </Link>
              }
            />
          )}
        </section>
      )}
    </>
  )
}

export function SubscriptionEditor({
  notify,
}: {
  notify: (message: string, tone?: ToastMessage['tone']) => void
}) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form).entries())
    if (Number(data.used_licenses) > Number(data.total_licenses)) {
      notify('Used licenses cannot exceed total licenses.', 'error')
      return
    }
    if (String(data.next_renewal_date) < String(data.subscription_start_date)) {
      notify('Next renewal must be on or after the subscription start date.', 'error')
      return
    }
    const body = {
      ...data,
      subscription_cost: Number(data.subscription_cost),
      total_licenses: Number(data.total_licenses),
      used_licenses: Number(data.used_licenses),
      auto_renewal: data.auto_renewal === 'on',
    }
    setSaving(true)
    try {
      const subscription = await request<Subscription>('/subscriptions', {
        method: 'POST',
        body: payload(body),
      })
      notify('Subscription created successfully.')
      navigate(`/subscriptions/${subscription.id}`)
    } catch (reason) {
      notify(getError(reason), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="back-link-wrap">
        <Link to="/subscriptions" className="back-link">
          <ArrowLeft size={15} /> Back to Subscriptions
        </Link>
      </div>
      <PageHeading
        title="Add Subscription"
        description="Record software service details, recurring billing, and license capacity."
      />
      <form className="form-sections" onSubmit={(e) => void submit(e)}>
        <section className="form-section">
          <div className="form-section-header">
            <h2>Subscription Information</h2>
            <p>Service identity and category</p>
          </div>
          <div className="form-grid">
            <Field
              name="subscription_name"
              label="Subscription Name"
              required
              placeholder="e.g. Google Workspace Business"
            />
            <Field
              name="service_provider"
              label="Service Provider"
              required
              placeholder="e.g. Google Cloud"
            />
            <Field
              name="subscription_category"
              label="Subscription Category"
              select
              options={SUB_CATEGORIES}
            />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-header">
            <h2>Billing Information</h2>
            <p>Recurring cost and renewal schedule</p>
          </div>
          <div className="form-grid">
            <Field
              name="subscription_cost"
              label="Subscription Cost (INR)"
              type="number"
              min="0.01"
              step="0.01"
              required
              placeholder="0.00"
            />
            <Field name="billing_cycle" label="Billing Cycle" select options={CYCLES} />
            <Field name="subscription_start_date" label="Subscription Start Date" type="date" required />
            <Field name="next_renewal_date" label="Next Renewal Date" type="date" required />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-header">
            <h2>License Management</h2>
            <p>Purchased and currently assigned seats</p>
          </div>
          <div className="form-grid">
            <Field
              name="total_licenses"
              label="Total Licenses"
              type="number"
              min="1"
              step="1"
              required
              defaultValue="1"
            />
            <Field
              name="used_licenses"
              label="Used Licenses"
              type="number"
              min="0"
              step="1"
              required
              defaultValue="0"
            />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-header">
            <h2>Subscription Configuration</h2>
            <p>Status and renewal preferences</p>
          </div>
          <div className="form-grid">
            <Field
              name="subscription_status"
              label="Subscription Status"
              select
              options={SUB_STATUSES}
              defaultValue="Active"
            />
            <label className="check-field">
              <input type="checkbox" name="auto_renewal" defaultChecked />
              <span>
                <strong>Auto-Renewal Enabled</strong>
                <small>Informational tracking only — no payment is processed automatically.</small>
              </span>
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-header">
            <h2>Additional Information</h2>
            <p>Optional notes</p>
          </div>
          <div className="form-grid">
            <Field name="notes" label="Notes" textarea placeholder="Optional notes about this subscription" />
          </div>
        </section>

        <div className="form-footer">
          <Link className="button button-secondary" to="/subscriptions">
            Cancel
          </Link>
          <Button type="submit" disabled={saving}>
            {saving && <LoaderCircle className="spinner" size={15} />}
            {saving ? 'Saving…' : 'Add Subscription'}
          </Button>
        </div>
      </form>
    </>
  )
}

export function SubscriptionDetail({
  notify,
}: {
  notify: (message: string, tone?: ToastMessage['tone']) => void
}) {
  const { id } = useParams()
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [renewOpen, setRenewOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setSubscription(await request<Subscription>(`/subscriptions/${id}`))
    } catch (reason) {
      setError(getError(reason))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget).entries())
    if (Number(data.used_licenses) > Number(data.total_licenses)) {
      notify('Used licenses cannot exceed total licenses.', 'error')
      return
    }
    if (String(data.next_renewal_date) < String(data.subscription_start_date)) {
      notify('Next renewal must be on or after the start date.', 'error')
      return
    }
    const nextStatus = String(data.subscription_status || '')
    if (
      subscription &&
      nextStatus !== subscription.subscription_status &&
      !window.confirm(`Change ${subscription.subscription_name} status to ${nextStatus}?`)
    ) {
      return
    }
    const body = {
      ...data,
      subscription_cost: Number(data.subscription_cost),
      total_licenses: Number(data.total_licenses),
      used_licenses: Number(data.used_licenses),
      auto_renewal: data.auto_renewal === 'on',
    }
    try {
      setSubscription(
        await request<Subscription>(`/subscriptions/${id}`, {
          method: 'PATCH',
          body: payload(body),
        }),
      )
      setEditing(false)
      notify('Subscription details saved.')
    } catch (reason) {
      notify(getError(reason), 'error')
    }
  }

  const confirmRenew = async () => {
    if (!subscription) return
    setBusy(true)
    try {
      await request(`/subscriptions/${id}/renew`, { method: 'POST' })
      setRenewOpen(false)
      notify('Subscription renewed. Next renewal date has been updated.')
      await load()
    } catch (reason) {
      notify(getError(reason), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading label="Loading subscription details…" />
  if (error || !subscription) {
    return <ErrorState error={error || 'Subscription not found.'} retry={() => void load()} />
  }

  const utilization = Number(
    subscription.license_utilization ??
      (subscription.total_licenses
        ? (subscription.used_licenses / subscription.total_licenses) * 100
        : 0),
  )
  const monthly = calcMonthly(subscription)
  const unusedCount =
    subscription.unused_licenses ??
    Math.max(0, subscription.total_licenses - subscription.used_licenses)
  const unusedMonthlyCost =
    subscription.estimated_monthly_unused_cost ??
    (subscription.total_licenses ? (monthly * unusedCount) / subscription.total_licenses : 0)

  return (
    <>
      <div className="back-link-wrap">
        <Link to="/subscriptions" className="back-link">
          <ArrowLeft size={15} /> Back to Subscriptions
        </Link>
      </div>
      <PageHeading
        title={subscription.subscription_name}
        description={`${subscription.service_provider} · ${subscription.subscription_category}`}
        action={
          !editing && (
            <div className="heading-actions">
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Edit Details
              </Button>
              {subscription.subscription_status === 'Active' && (
                <Button onClick={() => setRenewOpen(true)}>
                  <RefreshCw size={15} />
                  Renew Subscription
                </Button>
              )}
            </div>
          )
        }
      />

      {editing ? (
        <section className="form-section">
          <div className="form-section-header">
            <h2>Edit Subscription</h2>
            <p>Update billing, license counts, or status</p>
          </div>
          <form className="form-grid" onSubmit={(e) => void save(e)}>
            <Field
              name="subscription_name"
              label="Subscription Name"
              required
              defaultValue={subscription.subscription_name}
            />
            <Field
              name="service_provider"
              label="Service Provider"
              required
              defaultValue={subscription.service_provider}
            />
            <Field
              name="subscription_category"
              label="Category"
              select
              options={SUB_CATEGORIES}
              defaultValue={subscription.subscription_category}
            />
            <Field
              name="subscription_cost"
              label="Cost per Cycle (INR)"
              type="number"
              min="0.01"
              step="0.01"
              required
              defaultValue={subscription.subscription_cost}
            />
            <Field
              name="billing_cycle"
              label="Billing Cycle"
              select
              options={CYCLES}
              defaultValue={subscription.billing_cycle}
            />
            <Field
              name="subscription_start_date"
              label="Start Date"
              type="date"
              required
              defaultValue={subscription.subscription_start_date}
            />
            <Field
              name="next_renewal_date"
              label="Next Renewal Date"
              type="date"
              required
              defaultValue={subscription.next_renewal_date}
            />
            <Field
              name="total_licenses"
              label="Total Licenses"
              type="number"
              min="1"
              step="1"
              required
              defaultValue={subscription.total_licenses}
            />
            <Field
              name="used_licenses"
              label="Used Licenses"
              type="number"
              min="0"
              step="1"
              required
              defaultValue={subscription.used_licenses}
            />
            <Field
              name="subscription_status"
              label="Status"
              select
              options={SUB_STATUSES}
              defaultValue={subscription.subscription_status}
            />
            <label className="check-field">
              <input type="checkbox" name="auto_renewal" defaultChecked={subscription.auto_renewal} />
              <span>
                <strong>Auto-Renewal Enabled</strong>
                <small>Informational tracking only — no payment is processed.</small>
              </span>
            </label>
            <Field name="notes" label="Notes" textarea defaultValue={subscription.notes || ''} />
            <div className="form-footer field-wide">
              <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </section>
      ) : (
        <div className="detail-grid">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Financials &amp; Billing Schedule</h2>
                <p>Recurring cost and renewal configuration</p>
              </div>
              <StatusBadge status={subscription.subscription_status} />
            </div>
            <div className="panel-body">
              <div className="facts-grid">
                <Fact
                  label="Subscription Cost"
                  value={`${money(subscription.subscription_cost)} / ${subscription.billing_cycle}`}
                  mono
                />
                <Fact label="Monthly Equivalent" value={money(monthly)} mono />
                <Fact
                  label="Annual Equivalent"
                  value={money(subscription.annual_equivalent ?? monthly * 12)}
                  mono
                />
                <Fact label="Billing Cycle" value={subscription.billing_cycle} />
                <Fact label="Start Date" value={dateLabel(subscription.subscription_start_date)} mono />
                <Fact label="Next Renewal Date" value={dateLabel(subscription.next_renewal_date)} mono />
                <Fact
                  label="Auto-Renewal"
                  value={subscription.auto_renewal ? 'Enabled' : 'Disabled'}
                />
              </div>
              {subscription.notes && (
                <div className="notes-box">
                  <strong>Notes</strong>
                  <p>{subscription.notes}</p>
                </div>
              )}
            </div>
          </section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>License Utilization</h2>
                  <p>Seat allocation and potential optimization</p>
                </div>
                <span className="mono" style={{ fontSize: 16, fontWeight: 600 }}>
                  {Math.round(utilization)}%
                </span>
              </div>
              <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                  <span>
                    <strong>{subscription.used_licenses}</strong> of{' '}
                    <strong>{subscription.total_licenses}</strong> licenses in use
                  </span>
                  <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                    {unusedCount} unused
                  </span>
                </div>
                <div className="util-track" style={{ height: 10 }}>
                  <div
                    className={`util-fill ${utilization < 50 ? 'low' : ''}`}
                    style={{ width: `${Math.min(100, utilization)}%` }}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 8,
                    borderTop: '1px solid var(--border-default)',
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>Est. Monthly Unused Cost</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {money(unusedMonthlyCost)}
                  </span>
                </div>
                {utilization < 50 && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--warning-bg)',
                      border: '1px solid var(--warning-border)',
                      color: 'var(--warning-text)',
                      fontSize: 12.5,
                    }}
                  >
                    <AlertTriangle size={15} />
                    <span>Utilization is below 50%. Consider reducing seat count at renewal.</span>
                  </div>
                )}
              </div>
            </section>

            {subscription.renewal_history && subscription.renewal_history.length > 0 && (
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Renewal History</h2>
                    <p>Previously recorded renewals</p>
                  </div>
                </div>
                <div className="panel-body history-list">
                  {subscription.renewal_history.map((item) => (
                    <div className="history-item" key={item.id}>
                      <span className="mono" style={{ fontSize: 12.5 }}>
                        {dateLabel(item.previous_renewal_date)} → {dateLabel(item.new_renewal_date)}
                      </span>
                      <span className="mono" style={{ fontWeight: 500 }}>
                        {money(item.cost)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      <AnimatedModal
        open={renewOpen}
        title="Confirm Subscription Renewal"
        onClose={() => setRenewOpen(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Advancing the renewal date will record a new renewal entry using the calendar-based{' '}
            <strong>{subscription.billing_cycle}</strong> billing cycle.
          </p>
          <div
            className="facts-grid"
            style={{
              padding: 14,
              background: 'var(--bg-main)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            <Fact label="Subscription" value={subscription.subscription_name} />
            <Fact label="Billing Cycle" value={subscription.billing_cycle} />
            <Fact
              label="Current Renewal Date"
              value={dateLabel(subscription.next_renewal_date)}
              mono
            />
            <Fact label="Renewal Cost" value={money(subscription.subscription_cost)} mono />
          </div>
          <div className="form-footer">
            <Button variant="secondary" onClick={() => setRenewOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void confirmRenew()} disabled={busy}>
              {busy && <LoaderCircle className="spinner" size={15} />}
              {busy ? 'Renewing…' : 'Confirm Renewal'}
            </Button>
          </div>
        </div>
      </AnimatedModal>
    </>
  )
}
