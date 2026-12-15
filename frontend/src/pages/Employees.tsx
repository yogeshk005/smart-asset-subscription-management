import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, Search } from 'lucide-react'
import { getArray, payload, request, type Employee } from '../lib/api'
import {
  Button,
  EmptyState,
  ErrorState,
  Field,
  PageHeading,
  StatusBadge,
  getError,
  type ToastMessage,
} from '../components/ui-primitives'
import { SlideDrawer, TableSkeleton } from '../components/motion'

export function Employees({
  notify,
}: {
  notify: (message: string, tone?: ToastMessage['tone']) => void
}) {
  const [data, setData] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('All departments')
  const [status, setStatus] = useState('All statuses')
  const [sortBy, setSortBy] = useState<'name' | 'id'>('name')
  const [editing, setEditing] = useState<Employee | null | undefined>(undefined)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setData(getArray<Employee>(await request('/employees')))
    } catch (reason) {
      setError(getError(reason))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const departments = useMemo(
    () => [...new Set(data.map((e) => e.department).filter(Boolean))].sort(),
    [data],
  )

  const visible = useMemo(() => {
    return data
      .filter(
        (e) =>
          `${e.employee_name} ${e.employee_id} ${e.email}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (department === 'All departments' || e.department === department) &&
          (status === 'All statuses' || e.employment_status === status),
      )
      .sort((a, b) =>
        sortBy === 'id'
          ? a.employee_id.localeCompare(b.employee_id)
          : a.employee_name.localeCompare(b.employee_name),
      )
  }, [data, search, department, status, sortBy])

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = Object.fromEntries(form.entries())
    if (
      editing &&
      body.employment_status !== editing.employment_status &&
      !window.confirm(`Change ${editing.employee_name} to ${body.employment_status}?`)
    ) {
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await request(`/employees/${editing.id}`, { method: 'PATCH', body: payload(body) })
      } else {
        await request('/employees', { method: 'POST', body: payload(body) })
      }
      setEditing(undefined)
      notify(editing ? 'Employee updated successfully.' : 'Employee added successfully.')
      await load()
    } catch (reason) {
      notify(getError(reason), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeading
        title="Employees"
        description="Manage your organization directory and control asset assignment eligibility."
        action={
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} />
            Add Employee
          </Button>
        }
      />

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search by name, employee ID, or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search employees"
          />
        </div>
        <select
          className="filter-select"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          aria-label="Filter by department"
        >
          <option>All departments</option>
          {departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by employment status"
        >
          <option>All statuses</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
        <select
          className="filter-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'name' | 'id')}
          aria-label="Sort employees"
        >
          <option value="name">Sort: Name (A–Z)</option>
          <option value="id">Sort: Employee ID</option>
        </select>
        <span className="results-count">{visible.length} employees</span>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error ? (
        <ErrorState error={error} retry={() => void load()} />
      ) : (
        <section className="panel">
          {visible.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Name</th>
                    <th>Email Address</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((person) => (
                    <tr key={person.id}>
                      <td>
                        <span className="mono" style={{ fontSize: 13 }}>
                          {person.employee_id}
                        </span>
                      </td>
                      <td>
                        <span className="cell-primary">{person.employee_name}</span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{person.email}</td>
                      <td>{person.department}</td>
                      <td>
                        <StatusBadge status={person.employment_status} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => setEditing(person)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title={search || department !== 'All departments' || status !== 'All statuses' ? 'No matching employees' : 'No employees available'}
              text={
                search || department !== 'All departments' || status !== 'All statuses'
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Add your first employee to start assigning IT assets.'
              }
              action={
                !search && department === 'All departments' && status === 'All statuses' ? (
                  <Button onClick={() => setEditing(null)}>
                    <Plus size={15} />
                    Add Employee
                  </Button>
                ) : undefined
              }
            />
          )}
        </section>
      )}

      <SlideDrawer
        open={editing !== undefined}
        title={editing ? 'Edit Employee' : 'Add Employee'}
        subtitle={
          editing
            ? `Update directory details for ${editing.employee_name}`
            : 'Add a new team member to the organization directory'
        }
        onClose={() => setEditing(undefined)}
      >
        <form className="form-grid" onSubmit={(event) => void save(event)}>
          <Field
            name="employee_name"
            label="Employee Name"
            required
            defaultValue={editing?.employee_name}
            placeholder="e.g. Aanya Mehta"
          />
          <Field
            name="employee_id"
            label="Employee ID"
            required
            defaultValue={editing?.employee_id}
            placeholder="e.g. PA-1042"
          />
          <Field
            name="email"
            label="Email Address"
            type="email"
            required
            defaultValue={editing?.email}
            placeholder="name@company.com"
          />
          <Field
            name="department"
            label="Department"
            required
            defaultValue={editing?.department}
            placeholder="e.g. Engineering"
          />
          <Field
            name="employment_status"
            label="Employment Status"
            select
            options={['Active', 'Inactive']}
            defaultValue={editing?.employment_status || 'Active'}
          />
          <div className="form-footer field-wide">
            <Button type="button" variant="secondary" onClick={() => setEditing(undefined)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Employee'}
            </Button>
          </div>
        </form>
      </SlideDrawer>
    </>
  )
}
