import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, LoaderCircle, Plus, Search, ShieldCheck } from 'lucide-react'
import { dateLabel, getArray, money, payload, request, type Asset, type Employee } from '../lib/api'
import {
  Button,
  EmptyState,
  ErrorState,
  Fact,
  Field,
  Loading,
  PageHeading,
  StatusBadge,
  getError,
  type ToastMessage,
} from '../components/ui-primitives'
import { TableSkeleton } from '../components/motion'

const ASSET_CATEGORIES = [
  'Laptop',
  'Desktop',
  'Mobile Phone',
  'Monitor',
  'Networking Equipment',
  'Accessories',
  'Other',
]
const ASSET_STATUSES = ['Available', 'Assigned', 'Under Maintenance', 'Retired']

export function Assets() {
  const navigate = useNavigate()
  const [data, setData] = useState<Asset[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [category, setCategory] = useState('All categories')
  const [assigned, setAssigned] = useState('All employees')
  const [sort, setSort] = useState('purchase_date')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [assetList, employeeList] = await Promise.all([
        request<unknown>('/assets'),
        request<unknown>('/employees'),
      ])
      setData(getArray<Asset>(assetList))
      setEmployees(getArray<Employee>(employeeList))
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
        (asset) =>
          `${asset.asset_name} ${asset.asset_code} ${asset.serial_number} ${asset.brand}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (status === 'All statuses' || asset.asset_status === status) &&
          (category === 'All categories' || asset.asset_category === category) &&
          (assigned === 'All employees' ||
            (assigned === 'Unassigned'
              ? !asset.assigned_employee_id
              : asset.assigned_employee_id === Number(assigned))),
      )
      .sort((a, b) =>
        sort === 'purchase_price'
          ? Number(b.purchase_price) - Number(a.purchase_price)
          : String(b.purchase_date).localeCompare(String(a.purchase_date)),
      )
  }, [data, search, status, category, assigned, sort])

  return (
    <>
      <PageHeading
        title="IT Assets"
        description="Track company hardware inventory, employee assignments, and warranty coverage."
        action={
          <Link className="button button-primary" to="/assets/new">
            <Plus size={16} />
            Register Asset
          </Link>
        }
      />

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search asset name, ID, or serial number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search assets"
          />
        </div>
        <select
          className="filter-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option>All categories</option>
          {ASSET_CATEGORIES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
        >
          <option>All statuses</option>
          {ASSET_STATUSES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={assigned}
          onChange={(e) => setAssigned(e.target.value)}
          aria-label="Filter by assigned employee"
        >
          <option>All employees</option>
          <option>Unassigned</option>
          {employees.map((employee) => (
            <option value={employee.id} key={employee.id}>
              {employee.employee_name}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort assets"
        >
          <option value="purchase_date">Sort: Newest purchase</option>
          <option value="purchase_price">Sort: Highest value</option>
        </select>
        <span className="results-count">{visible.length} assets</span>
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
                    <th>Asset ID</th>
                    <th>Asset Name</th>
                    <th>Category</th>
                    <th>Brand</th>
                    <th>Purchase Price</th>
                    <th>Assigned Employee</th>
                    <th>Warranty Expiry</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((asset) => {
                    const ownerName =
                      asset.assigned_employee?.employee_name ||
                      employees.find((e) => e.id === asset.assigned_employee_id)?.employee_name
                    return (
                      <tr
                        key={asset.id}
                        className="clickable-row"
                        onClick={() => navigate(`/assets/${asset.id}`)}
                      >
                        <td>
                          <span className="mono" style={{ fontSize: 13 }}>
                            {asset.asset_code}
                          </span>
                        </td>
                        <td>
                          <span className="cell-primary">{asset.asset_name}</span>
                          <span className="cell-secondary mono">{asset.serial_number}</span>
                        </td>
                        <td>{asset.asset_category}</td>
                        <td>{asset.brand}</td>
                        <td className="mono">{money(asset.purchase_price)}</td>
                        <td>
                          {ownerName ? (
                            ownerName
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                          )}
                        </td>
                        <td className="mono" style={{ fontSize: 13 }}>
                          {dateLabel(asset.warranty_expiry_date)}
                        </td>
                        <td>
                          <StatusBadge status={asset.asset_status} />
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <Link className="row-action" to={`/assets/${asset.id}`}>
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
                category !== 'All categories' ||
                status !== 'All statuses' ||
                assigned !== 'All employees'
                  ? 'No assets found'
                  : 'No assets registered'
              }
              text="Try adjusting your filters or register a new IT asset."
              action={
                <Link className="button button-primary" to="/assets/new">
                  <Plus size={15} />
                  Register Asset
                </Link>
              }
            />
          )}
        </section>
      )}
    </>
  )
}

export function AssetEditor({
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
    if (String(data.warranty_expiry_date) < String(data.purchase_date)) {
      notify('Warranty expiry must be on or after the purchase date.', 'error')
      return
    }
    setSaving(true)
    try {
      const asset = await request<Asset>('/assets', { method: 'POST', body: payload(data) })
      notify('Asset registered successfully.')
      navigate(`/assets/${asset.id}`)
    } catch (reason) {
      notify(getError(reason), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="back-link-wrap">
        <Link to="/assets" className="back-link">
          <ArrowLeft size={15} /> Back to IT Assets
        </Link>
      </div>
      <PageHeading
        title="Register IT Asset"
        description="Record hardware details, purchase information, and warranty coverage."
      />
      <form className="form-sections" onSubmit={(e) => void submit(e)}>
        <section className="form-section">
          <div className="form-section-header">
            <h2>Basic Information</h2>
            <p>Core hardware identity and classification</p>
          </div>
          <div className="form-grid">
            <Field name="asset_name" label="Asset Name" required placeholder="e.g. Engineering MacBook Pro" />
            <Field name="asset_code" label="Asset ID" required placeholder="e.g. AST-2024-018" />
            <Field name="asset_category" label="Asset Category" select options={ASSET_CATEGORIES} />
            <Field name="brand" label="Brand" required placeholder="e.g. Apple" />
            <Field name="model" label="Model" required placeholder="e.g. MacBook Pro 14 M3" />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-header">
            <h2>Identification</h2>
            <p>Manufacturer tracking details</p>
          </div>
          <div className="form-grid">
            <Field
              name="serial_number"
              label="Serial Number"
              required
              placeholder="Manufacturer serial number"
            />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-header">
            <h2>Purchase Information</h2>
            <p>Financials and warranty coverage dates</p>
          </div>
          <div className="form-grid">
            <Field name="purchase_date" label="Purchase Date" type="date" required />
            <Field
              name="purchase_price"
              label="Purchase Price (INR)"
              type="number"
              min="0.01"
              step="0.01"
              required
              placeholder="0.00"
            />
            <Field name="warranty_expiry_date" label="Warranty Expiry Date" type="date" required />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-header">
            <h2>Additional Information</h2>
            <p>Optional operational notes</p>
          </div>
          <div className="form-grid">
            <Field name="notes" label="Notes" textarea placeholder="Optional notes about this asset" />
          </div>
        </section>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
            <ShieldCheck size={16} color="var(--brand-primary)" />
            <span>
              New assets are registered with <strong>Available</strong> status.
            </span>
          </div>
          <div className="form-footer" style={{ paddingTop: 0 }}>
            <Link className="button button-secondary" to="/assets">
              Cancel
            </Link>
            <Button type="submit" disabled={saving}>
              {saving && <LoaderCircle className="spinner" size={15} />}
              {saving ? 'Registering…' : 'Register Asset'}
            </Button>
          </div>
        </div>
      </form>
    </>
  )
}

export function AssetDetail({
  notify,
}: {
  notify: (message: string, tone?: ToastMessage['tone']) => void
}) {
  const { id } = useParams()
  const [asset, setAsset] = useState<Asset | null>(null)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [employeeId, setEmployeeId] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [assetData, people] = await Promise.all([
        request<Asset>(`/assets/${id}`),
        request<unknown>('/employees'),
      ])
      setAsset(assetData)
      setEmployees(getArray<Employee>(people))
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
    if (!asset) return
    const body = Object.fromEntries(new FormData(event.currentTarget).entries())
    if (String(body.warranty_expiry_date) < String(body.purchase_date)) {
      notify('Warranty expiry must be on or after the purchase date.', 'error')
      return
    }
    if (
      asset.asset_status !== 'Assigned' &&
      body.asset_status &&
      body.asset_status !== asset.asset_status &&
      !window.confirm(`Change this asset’s status to ${body.asset_status}?`)
    ) {
      return
    }
    try {
      const updated = await request<Asset>(`/assets/${id}`, {
        method: 'PATCH',
        body: payload({ ...body, purchase_price: Number(body.purchase_price) }),
      })
      setAsset(updated)
      setEditing(false)
      notify('Asset details saved.')
    } catch (reason) {
      notify(getError(reason), 'error')
    }
  }

  const assignment = async (action: 'assign' | 'unassign') => {
    if (!asset) return
    if (action === 'assign' && !employeeId) {
      notify('Select an active employee first.', 'error')
      return
    }
    const msg =
      action === 'assign'
        ? 'Assign this asset to the selected employee?'
        : 'Unassign this asset from its current owner?'
    if (!window.confirm(msg)) return

    setBusy(true)
    try {
      await request(`/assets/${id}/${action}`, {
        method: 'POST',
        ...(action === 'assign' ? { body: payload({ employee_id: Number(employeeId) }) } : {}),
      })
      notify(action === 'assign' ? 'Asset assigned successfully.' : 'Asset unassigned successfully.')
      setEmployeeId('')
      await load()
    } catch (reason) {
      notify(getError(reason), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading label="Loading asset details…" />
  if (error || !asset) return <ErrorState error={error || 'Asset not found.'} retry={() => void load()} />

  return (
    <>
      <div className="back-link-wrap">
        <Link to="/assets" className="back-link">
          <ArrowLeft size={15} /> Back to IT Assets
        </Link>
      </div>
      <PageHeading
        title={asset.asset_name}
        description={`${asset.asset_code} · ${asset.brand} ${asset.model} · Serial ${asset.serial_number}`}
        action={
          !editing && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit Details
            </Button>
          )
        }
      />

      {editing ? (
        <section className="form-section">
          <div className="form-section-header">
            <h2>Edit Asset Details</h2>
            <p>Update hardware specifications, purchase info, or status</p>
          </div>
          <form className="form-grid" onSubmit={(e) => void save(e)}>
            <Field name="asset_name" label="Asset Name" required defaultValue={asset.asset_name} />
            <Field name="asset_code" label="Asset ID" required defaultValue={asset.asset_code} />
            <Field
              name="asset_category"
              label="Category"
              select
              options={ASSET_CATEGORIES}
              defaultValue={asset.asset_category}
            />
            <Field name="brand" label="Brand" required defaultValue={asset.brand} />
            <Field name="model" label="Model" required defaultValue={asset.model} />
            <Field name="serial_number" label="Serial Number" required defaultValue={asset.serial_number} />
            <Field
              name="purchase_date"
              label="Purchase Date"
              type="date"
              required
              defaultValue={asset.purchase_date}
            />
            <Field
              name="purchase_price"
              label="Purchase Price (INR)"
              type="number"
              min="0.01"
              step="0.01"
              required
              defaultValue={asset.purchase_price}
            />
            <Field
              name="warranty_expiry_date"
              label="Warranty Expiry Date"
              type="date"
              required
              defaultValue={asset.warranty_expiry_date}
            />
            {asset.asset_status !== 'Assigned' && (
              <Field
                name="asset_status"
                label="Asset Status"
                select
                options={ASSET_STATUSES.filter((s) => s !== 'Assigned')}
                defaultValue={asset.asset_status}
              />
            )}
            <Field name="notes" label="Notes" textarea defaultValue={asset.notes || ''} />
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
                <h2>Hardware &amp; Purchase Details</h2>
                <p>Specifications and warranty coverage</p>
              </div>
              <StatusBadge status={asset.asset_status} />
            </div>
            <div className="panel-body">
              <div className="facts-grid">
                <Fact label="Asset ID" value={asset.asset_code} mono />
                <Fact label="Category" value={asset.asset_category} />
                <Fact label="Brand &amp; Model" value={`${asset.brand} ${asset.model}`} />
                <Fact label="Serial Number" value={asset.serial_number} mono />
                <Fact label="Purchase Price" value={money(asset.purchase_price)} mono />
                <Fact label="Purchase Date" value={dateLabel(asset.purchase_date)} mono />
                <Fact label="Warranty Expiry" value={dateLabel(asset.warranty_expiry_date)} mono />
              </div>
              {asset.notes && (
                <div className="notes-box">
                  <strong>Notes</strong>
                  <p>{asset.notes}</p>
                </div>
              )}
            </div>
          </section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Assignment</h2>
                  <p>Only active employees can be assigned equipment</p>
                </div>
              </div>
              <div className="panel-body assign-box">
                {asset.assigned_employee_id ? (
                  <>
                    <div className="assigned-card">
                      <span className="avatar">
                        {(asset.assigned_employee?.employee_name || 'EM')
                          .split(' ')
                          .map((x) => x[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </span>
                      <div className="profile-info">
                        <strong>
                          {asset.assigned_employee?.employee_name ||
                            `Employee #${asset.assigned_employee_id}`}
                        </strong>
                        <span>{asset.assigned_employee?.department || 'Current owner'}</span>
                      </div>
                    </div>
                    <Button
                      variant="danger"
                      disabled={busy}
                      onClick={() => void assignment('unassign')}
                    >
                      {busy && <LoaderCircle className="spinner" size={15} />}
                      Unassign Asset
                    </Button>
                  </>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                      This asset is currently unassigned.
                    </p>
                    <select
                      className="filter-select"
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      disabled={asset.asset_status !== 'Available'}
                      aria-label="Select active employee"
                    >
                      <option value="">Select an active employee…</option>
                      {employees
                        .filter((e) => e.employment_status === 'Active')
                        .map((e) => (
                          <option value={e.id} key={e.id}>
                            {e.employee_name} · {e.department}
                          </option>
                        ))}
                    </select>
                    <Button
                      disabled={busy || asset.asset_status !== 'Available'}
                      onClick={() => void assignment('assign')}
                    >
                      {busy && <LoaderCircle className="spinner" size={15} />}
                      Assign Asset
                    </Button>
                    {asset.asset_status !== 'Available' && (
                      <small style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        Only assets with Available status can be assigned.
                      </small>
                    )}
                  </>
                )}
              </div>
            </section>

            {asset.history && asset.history.length > 0 && (
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Assignment History</h2>
                    <p>Recent ownership changes</p>
                  </div>
                </div>
                <div className="panel-body history-list">
                  {asset.history.map((item) => (
                    <div className="history-item" key={item.id}>
                      <span>
                        <strong>
                          {['assign', 'assigned'].includes(item.action.toLowerCase())
                            ? 'Assigned'
                            : 'Unassigned'}
                        </strong>
                        {item.employee?.employee_name ? ` · ${item.employee.employee_name}` : ''}
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {dateLabel(item.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  )
}
