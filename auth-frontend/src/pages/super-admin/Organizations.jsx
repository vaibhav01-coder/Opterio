import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../../components/ErrorMessage'
import LoadingSpinner from '../../components/LoadingSpinner'
import apiClient from '../../api/client'

function OrgForm({ onCreated, onCancel }) {
  const [form, setForm] = useState({ name: '', industry: '', plan: 'starter' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const res = await apiClient.post('/orgs', form)
      onCreated(res.data)
    } catch (e) { setErr(e.response?.data?.detail || e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="form-panel">
      <h4>New Organization</h4>
      {err && <p style={{ color: 'var(--color-danger-text)', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label>Organization Name</label>
              <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-panel__field">
              <label>Industry</label>
              <input value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))} placeholder="e.g. Finance, Healthcare" />
            </div>
          </div>
          <div className="form-panel__field">
            <label>Plan</label>
            <select value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))}>
              <option value="starter">Starter</option>
              <option value="professional">Professional</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Organization'}</button>
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

function UserForm({ orgId, onCreated, onCancel }) {
  const [form, setForm] = useState({ email: '', password: '', full_name: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const res = await apiClient.post(`/orgs/${orgId}/users`, form)
      onCreated(res.data)
    } catch (e) { setErr(e.response?.data?.detail || e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="form-panel" style={{ marginTop: 10 }}>
      <h4>Add User to Organization</h4>
      {err && <p style={{ color: 'var(--color-danger-text)', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label>Email</label>
              <input type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-panel__field">
              <label>Full Name</label>
              <input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
            </div>
          </div>
          <div className="form-panel__field">
            <label>Password</label>
            <input type="password" required value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          </div>
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Adding…' : 'Add User'}</button>
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

export default function Organizations() {
  const [orgs, setOrgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [expanded, setExpanded] = useState(null)
  const [orgUsers, setOrgUsers] = useState({})
  const [showUserForm, setShowUserForm] = useState(null)

  useEffect(() => {
    let active = true
    apiClient.get('/orgs')
      .then(res => { if (active) setOrgs(Array.isArray(res.data) ? res.data : []) })
      .catch(e => { if (active) setError(e.response?.data?.detail || e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function loadOrgUsers(orgId) {
    if (orgUsers[orgId]) return
    try {
      const res = await apiClient.get(`/orgs/${orgId}/users`)
      setOrgUsers(m => ({ ...m, [orgId]: Array.isArray(res.data) ? res.data : [] }))
    } catch { setOrgUsers(m => ({ ...m, [orgId]: [] })) }
  }

  function toggleOrg(orgId) {
    if (expanded === orgId) { setExpanded(null); return }
    setExpanded(orgId)
    loadOrgUsers(orgId)
  }

  if (loading) return <LoadingSpinner message="Loading organizations…" />
  if (error) return <ErrorMessage message={error} />

  return (
    <div className="workspace-shell__inner">
      <div className="page-section-header">
        <h3>Organizations ({orgs.length})</h3>
        <button type="button" className="btn-primary" onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Cancel' : '+ New Organization'}
        </button>
      </div>

      {showForm && (
        <OrgForm
          onCreated={org => { setOrgs(os => [...os, org]); setShowForm(false) }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Slug</th>
              <th>Industry</th>
              <th>Plan</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orgs.length === 0 && (
              <tr><td colSpan={6} className="data-table__empty">No organizations yet.</td></tr>
            )}
            {orgs.map(org => (
              <>
                <tr key={org.id}>
                  <td>{org.id}</td>
                  <td><strong>{org.name}</strong></td>
                  <td style={{ fontSize: '.84rem', color: 'var(--color-muted)' }}>{org.slug}</td>
                  <td>{org.industry || '—'}</td>
                  <td>{org.plan || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <Link
                        to={`/super-admin/organizations/${org.id}`}
                        className="btn-primary"
                        style={{ minHeight: 32, padding: '0 12px', fontSize: '.82rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                      >
                        Drill Down →
                      </Link>
                      <button type="button" className="btn-secondary" style={{ minHeight: 32, padding: '0 12px', fontSize: '.82rem' }} onClick={() => toggleOrg(org.id)}>
                        {expanded === org.id ? 'Hide' : 'Quick Users'}
                      </button>
                    </div>
                  </td>
                </tr>
                {expanded === org.id && (
                  <tr key={`${org.id}-detail`}>
                    <td colSpan={6} style={{ padding: '0 16px 16px', background: 'var(--color-surface-soft)' }}>
                      <div className="org-detail-panel">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                          <h4 style={{ margin: 0 }}>Users in {org.name}</h4>
                          <button type="button" className="btn-primary" style={{ minHeight: 34, padding: '0 14px', fontSize: '.82rem' }} onClick={() => setShowUserForm(showUserForm === org.id ? null : org.id)}>
                            {showUserForm === org.id ? 'Cancel' : '+ Add User'}
                          </button>
                        </div>
                        {showUserForm === org.id && (
                          <UserForm
                            orgId={org.id}
                            onCreated={u => { setOrgUsers(m => ({ ...m, [org.id]: [...(m[org.id] ?? []), u] })); setShowUserForm(null) }}
                            onCancel={() => setShowUserForm(null)}
                          />
                        )}
                        {(orgUsers[org.id] ?? []).length === 0
                          ? <p style={{ color: 'var(--color-muted)', fontSize: '.9rem' }}>No users yet.</p>
                          : (
                            <div className="data-table-wrapper">
                              <table className="data-table">
                                <thead>
                                  <tr><th>Email</th><th>Role</th><th>Active</th></tr>
                                </thead>
                                <tbody>
                                  {(orgUsers[org.id] ?? []).map(u => (
                                    <tr key={u.id}>
                                      <td>{u.email}</td>
                                      <td>{u.role}</td>
                                      <td>{u.is_active ? '✓' : '✗'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
