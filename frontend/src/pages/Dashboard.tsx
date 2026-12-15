import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Check, Plus, RefreshCw } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { dateLabel, getArray, money, request, type Asset, type Subscription } from '../lib/api'
import {
  Button,
  EmptyState,
  ErrorState,
  PageHeading,
  StatusBadge,
  daysRemainingIst,
  getError,
} from '../components/ui-primitives'
import { AnimatedNumber, StaggerContainer, StaggerItem, TableSkeleton } from '../components/motion'

const CHART_COLORS = ['#245C46', '#467D66', '#6E9C87', '#9BBBAE', '#C3D6CC', '#66716A', '#9EA7A0']

function listFrom(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    if (Array.isArray(source[key])) return source[key] as Record<string, unknown>[]
  }
  return []
}

function pickSeries(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const raw = source[key]
    if (!Array.isArray(raw)) continue
    return raw.map((entry) => {
      if (Array.isArray(entry)) return { name: String(entry[0]), value: Number(entry[1] || 0) }
      const row = entry as Record<string, unknown>
      return {
        name: String(row.name ?? row.category ?? row.service_provider ?? row.provider ?? row.label ?? 'Other'),
        value: Number(row.value ?? row.amount ?? row.monthly_equivalent ?? row.total ?? row.count ?? 0),
      }
    })
  }
  return []
}

function sumBy<T>(items: T[], name: (item: T) => string, value: (item: T) => number) {
  const totals = new Map<string, number>()
  items.forEach((item) => totals.set(name(item), (totals.get(name(item)) || 0) + value(item)))
  return [...totals].map(([label, amount]) => ({ name: label, value: amount }))
}

export function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState<Record<string, unknown>>({})
  const [expenses, setExpenses] = useState<Record<string, unknown>>({})
  const [alerts, setAlerts] = useState<Record<string, unknown>>({})
  const [assets, setAssets] = useState<Asset[]>([])
  const [subs, setSubs] = useState<Subscription[]>([])

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [s, e, a, assetList, subList] = await Promise.all([
        request<Record<string, unknown>>('/dashboard/summary'),
        request<Record<string, unknown>>('/dashboard/expenses'),
        request<Record<string, unknown>>('/dashboard/upcoming-renewals'),
        request<unknown>('/assets'),
        request<unknown>('/subscriptions'),
      ])
      setSummary(s || {})
      setExpenses(e || {})
      setAlerts(a || {})
      setAssets(getArray<Asset>(assetList))
      setSubs(getArray<Subscription>(subList))
    } catch (reason) {
      setError(getError(reason))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const activeSubs = subs.filter((s) => s.subscription_status === 'Active')
  const renewals = listFrom(alerts, ['upcoming_renewals', 'upcoming_subscriptions', 'renewals'])
  const warranties = listFrom(alerts, ['warranty_expiries', 'upcoming_warranties', 'upcoming_assets', 'warranties'])

  const fallbackStats: Record<string, number> = {
    total_it_assets: assets.length,
    assigned_assets: assets.filter((a) => a.asset_status === 'Assigned').length,
    available_assets: assets.filter((a) => a.asset_status === 'Available').length,
    assets_under_maintenance: assets.filter((a) => a.asset_status === 'Under Maintenance').length,
    total_asset_purchase_value: assets.reduce((sum, a) => sum + Number(a.purchase_price || 0), 0),
    active_software_subscriptions: activeSubs.length,
    estimated_monthly_subscription_expenses: activeSubs.reduce(
      (sum, s) =>
        sum +
        Number(
          s.monthly_equivalent ??
            Number(s.subscription_cost) /
              ({ Monthly: 1, Quarterly: 3, 'Half-Yearly': 6, Yearly: 12 }[s.billing_cycle] || 1),
        ),
      0,
    ),
    estimated_annual_subscription_expenses: activeSubs.reduce(
      (sum, s) =>
        sum +
        Number(
          s.annual_equivalent ??
            Number(s.subscription_cost) *
              ({ Monthly: 12, Quarterly: 4, 'Half-Yearly': 2, Yearly: 1 }[s.billing_cycle] || 12),
        ),
      0,
    ),
    subscriptions_renewing_within_30_days: renewals.length,
    assets_with_warranty_expiring_within_30_days: warranties.length,
    total_unused_software_licenses: activeSubs.reduce(
      (sum, s) => sum + Number(s.unused_licenses ?? Math.max(0, s.total_licenses - s.used_licenses)),
      0,
    ),
    estimated_monthly_unused_license_cost: activeSubs.reduce(
      (sum, s) => sum + Number(s.estimated_monthly_unused_cost || 0),
      0,
    ),
  }

  const val = (key: string): number => {
    const camel = key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
    const raw = summary[key] ?? summary[camel]
    return raw !== undefined && raw !== null ? Number(raw) : fallbackStats[key] ?? 0
  }

  const expenseSeries = pickSeries(expenses, [
    'by_category',
    'category_breakdown',
    'subscription_expenses_by_category',
    'monthly_by_provider',
  ])
  const assetSeries = pickSeries(expenses, [
    'assets_by_category',
    'asset_distribution_by_category',
    'asset_categories',
  ])

  const subscriptionData = expenseSeries.length
    ? expenseSeries
    : sumBy(
        activeSubs,
        (s) => s.subscription_category,
        (s) =>
          Number(
            s.monthly_equivalent ??
              Number(s.subscription_cost) /
                ({ Monthly: 1, Quarterly: 3, 'Half-Yearly': 6, Yearly: 12 }[s.billing_cycle] || 1),
          ),
      )

  const assetData = assetSeries.length
    ? assetSeries
    : sumBy(assets, (a) => a.asset_category, () => 1)

  const totalAssetCount = assets.length || assetData.reduce((sum, item) => sum + item.value, 0)

  return (
    <>
      <PageHeading
        title="Technology Overview"
        description="A consolidated view of your organization's IT infrastructure, software subscriptions and technology spending."
        action={
          <>
            <Link className="button button-secondary" to="/assets/new">
              <Plus size={15} />
              Register Asset
            </Link>
            <Link className="button button-primary" to="/subscriptions/new">
              <Plus size={15} />
              Add Subscription
            </Link>
            <Button variant="secondary" onClick={() => void load()} title="Refresh dashboard">
              <RefreshCw size={15} />
            </Button>
          </>
        }
      />

      {loading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : error ? (
        <ErrorState error={error} retry={() => void load()} />
      ) : (
        <StaggerContainer>
          {/* Editorial Financial Strip */}
          <StaggerItem>
            <div className="finance-strip">
              <div className="finance-cell">
                <span className="finance-cell-label">Est. Monthly Subscription Spend</span>
                <span className="finance-cell-value brand">
                  <AnimatedNumber
                    value={val('estimated_monthly_subscription_expenses')}
                    format={(n) => money(n)}
                  />
                </span>
                <span className="finance-cell-sub">
                  Across {val('active_software_subscriptions')} active subscriptions
                </span>
              </div>
              <div className="finance-cell">
                <span className="finance-cell-label">Est. Annual Subscription Spend</span>
                <span className="finance-cell-value">
                  <AnimatedNumber
                    value={val('estimated_annual_subscription_expenses')}
                    format={(n) => money(n)}
                  />
                </span>
                <span className="finance-cell-sub">Projected 12-month run rate</span>
              </div>
              <div className="finance-cell">
                <span className="finance-cell-label">Total IT Asset Purchase Value</span>
                <span className="finance-cell-value">
                  <AnimatedNumber
                    value={val('total_asset_purchase_value')}
                    format={(n) => money(n)}
                  />
                </span>
                <span className="finance-cell-sub">
                  {val('total_it_assets')} registered hardware assets
                </span>
              </div>
              <div className="finance-cell">
                <span className="finance-cell-label">Est. Monthly Unused License Cost</span>
                <span
                  className={`finance-cell-value ${
                    val('estimated_monthly_unused_license_cost') > 0 ? 'warn' : ''
                  }`}
                >
                  <AnimatedNumber
                    value={val('estimated_monthly_unused_license_cost')}
                    format={(n) => money(n)}
                  />
                </span>
                <span className="finance-cell-sub">
                  {val('total_unused_software_licenses')} unallocated software seats
                </span>
              </div>
            </div>
          </StaggerItem>

          {/* Operational KPIs */}
          <StaggerItem>
            <div className="kpi-sections">
              <section className="kpi-section">
                <div className="kpi-section-title">
                  <span>IT Asset Overview</span>
                  <Link
                    to="/assets"
                    style={{ color: 'var(--brand-primary)', textTransform: 'none', letterSpacing: 0 }}
                  >
                    View inventory →
                  </Link>
                </div>
                <div className="kpi-grid">
                  <Link to="/assets" className="kpi-block clickable">
                    <span className="kpi-label">Total IT Assets</span>
                    <span className="kpi-value">
                      <AnimatedNumber value={val('total_it_assets')} />
                    </span>
                  </Link>
                  <Link to="/assets" className="kpi-block clickable">
                    <span className="kpi-label">Assigned</span>
                    <span className="kpi-value">
                      <AnimatedNumber value={val('assigned_assets')} />
                    </span>
                  </Link>
                  <Link to="/assets" className="kpi-block clickable">
                    <span className="kpi-label">Available</span>
                    <span className="kpi-value">
                      <AnimatedNumber value={val('available_assets')} />
                    </span>
                  </Link>
                  <Link to="/assets" className="kpi-block clickable">
                    <span className="kpi-label">Under Maintenance</span>
                    <span
                      className={`kpi-value ${val('assets_under_maintenance') > 0 ? 'warning' : ''}`}
                    >
                      <AnimatedNumber value={val('assets_under_maintenance')} />
                    </span>
                  </Link>
                </div>
              </section>

              <section className="kpi-section">
                <div className="kpi-section-title">
                  <span>Upcoming Attention &amp; Optimization</span>
                  <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>
                    Next 30 days (IST)
                  </span>
                </div>
                <div className="kpi-grid">
                  <Link to="/subscriptions" className="kpi-block clickable">
                    <span className="kpi-label">Renewing (30d)</span>
                    <span
                      className={`kpi-value ${
                        val('subscriptions_renewing_within_30_days') > 0 ? 'warning' : ''
                      }`}
                    >
                      <AnimatedNumber value={val('subscriptions_renewing_within_30_days')} />
                    </span>
                  </Link>
                  <Link to="/assets" className="kpi-block clickable">
                    <span className="kpi-label">Warranties Expiring</span>
                    <span
                      className={`kpi-value ${
                        val('assets_with_warranty_expiring_within_30_days') > 0 ? 'warning' : ''
                      }`}
                    >
                      <AnimatedNumber value={val('assets_with_warranty_expiring_within_30_days')} />
                    </span>
                  </Link>
                  <Link to="/subscriptions" className="kpi-block clickable">
                    <span className="kpi-label">Unused Licenses</span>
                    <span className="kpi-value">
                      <AnimatedNumber value={val('total_unused_software_licenses')} />
                    </span>
                  </Link>
                  <Link to="/subscriptions" className="kpi-block clickable">
                    <span className="kpi-label">Active Subscriptions</span>
                    <span className="kpi-value">
                      <AnimatedNumber value={val('active_software_subscriptions')} />
                    </span>
                  </Link>
                </div>
              </section>
            </div>
          </StaggerItem>

          {/* Charts */}
          <StaggerItem>
            <div className="dashboard-charts-grid">
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Subscription Expenses by Category</h2>
                    <p>Monthly equivalent spend in INR</p>
                  </div>
                  <StatusBadge status="Active" />
                </div>
                <div className="panel-body">
                  {subscriptionData.length ? (
                    <div className="chart-box">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={subscriptionData}
                          layout="vertical"
                          margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
                        >
                          <CartesianGrid stroke="#E2E7E2" horizontal={false} />
                          <XAxis
                            type="number"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#66716A', fontSize: 11 }}
                            tickFormatter={(value: number) =>
                              value >= 1000 ? `₹${Math.round(value / 1000)}k` : `₹${value}`
                            }
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={148}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#66716A', fontSize: 11 }}
                            interval={0}
                          />
                          <Tooltip
                            formatter={(value) => [money(value), 'Monthly Spend']}
                            contentStyle={{
                              border: '1px solid #E2E7E2',
                              borderRadius: 6,
                              fontSize: 12,
                              backgroundColor: '#FFFFFF',
                            }}
                          />
                          <Bar dataKey="value" fill="#245C46" radius={[0, 4, 4, 0]} maxBarSize={22} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <EmptyState
                      title="No subscription expense data"
                      text="Add an active subscription to visualize recurring monthly spend."
                    />
                  )}
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2>IT Asset Distribution by Category</h2>
                    <p>Hardware inventory breakdown</p>
                  </div>
                  <Link className="row-action" to="/assets">
                    View all <ArrowRight size={13} />
                  </Link>
                </div>
                <div className="panel-body">
                  {assetData.length ? (
                    <div className="donut-layout">
                      <div className="donut-wrap">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={assetData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={56}
                              outerRadius={82}
                              paddingAngle={2}
                              stroke="none"
                            >
                              {assetData.map((item, index) => (
                                <Cell
                                  key={item.name}
                                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value) => [value, 'Assets']}
                              contentStyle={{
                                border: '1px solid #E2E7E2',
                                borderRadius: 6,
                                fontSize: 12,
                                backgroundColor: '#FFFFFF',
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="donut-center">
                          <strong>{totalAssetCount}</strong>
                          <span>assets</span>
                        </div>
                      </div>
                      <div className="chart-legend">
                        {assetData.slice(0, 6).map((item, index) => (
                          <div className="legend-row" key={item.name}>
                            <div className="legend-left">
                              <span
                                className="legend-swatch"
                                style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                              />
                              <span className="legend-name">{item.name}</span>
                            </div>
                            <span className="legend-val">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      title="No assets registered"
                      text="Register IT assets to see category distribution."
                    />
                  )}
                </div>
              </section>
            </div>
          </StaggerItem>

          {/* Operational Activity */}
          <StaggerItem>
            <div className="alerts-grid">
              <AlertPanel
                title="Upcoming Subscription Renewals"
                subtitle="Active subscriptions renewing within 30 days"
                items={renewals}
                type="renewal"
              />
              <AlertPanel
                title="Upcoming Warranty Expirations"
                subtitle="IT assets with warranty expiring within 30 days"
                items={warranties}
                type="warranty"
              />
            </div>
          </StaggerItem>
        </StaggerContainer>
      )}
    </>
  )
}

function AlertPanel({
  title,
  subtitle,
  items,
  type,
}: {
  title: string
  subtitle: string
  items: Record<string, unknown>[]
  type: 'renewal' | 'warranty'
}) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <span className="mono" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
          {items.length}
        </span>
      </div>
      {items.length ? (
        <div className="alert-list">
          {items.slice(0, 6).map((item, index) => {
            const name = String(
              item.subscription_name ??
                item.asset_name ??
                item.name ??
                item.title ??
                (type === 'renewal' ? 'Subscription' : 'IT Asset'),
            )
            const sub = String(item.service_provider ?? item.asset_code ?? item.asset_category ?? '')
            const date = String(item.next_renewal_date ?? item.warranty_expiry_date ?? item.date ?? '')
            const days = daysRemainingIst(date)
            const target = type === 'renewal' ? `/subscriptions/${item.id}` : `/assets/${item.id}`

            return (
              <Link className="alert-item" to={target} key={`${name}-${index}`}>
                <div className="alert-item-main">
                  <strong>{name}</strong>
                  <span>{sub}</span>
                </div>
                <div className="alert-item-meta">
                  <span className="alert-date">{dateLabel(date)}</span>
                  {days !== null && (
                    <span className={`days-pill ${days <= 7 ? 'urgent' : ''}`}>
                      {days <= 0 ? 'Due today' : `${days}d left`}
                    </span>
                  )}
                  <ArrowRight size={14} color="var(--text-muted)" />
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div
          className="panel-body"
          style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)' }}
        >
          <Check size={16} color="var(--success-text)" />
          <span>
            You&apos;re all caught up. No{' '}
            {type === 'renewal' ? 'subscription renewals' : 'warranty expirations'} due within the
            next 30 days.
          </span>
        </div>
      )}
    </section>
  )
}
