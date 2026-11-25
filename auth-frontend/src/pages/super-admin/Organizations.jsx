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
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 mb-5 text-white">
      <h4 className="font-bold text-base text-white mb-4">New Organization</h4>
      {err && <p style={{ color: '#FCA5A5', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label style={{ color: '#CBD5E1' }}>Organization Name</label>
              <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-panel__field">
              <label style={{ color: '#CBD5E1' }}>Industry</label>
              <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40" value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))} placeholder="e.g. Finance, Healthcare" />
            </div>
          </div>
          <div className="form-panel__field">
            <label style={{ color: '#CBD5E1' }}>Plan</label>
            <select className="w-full rounded-xl border border-white/15 bg-[#1F292E] px-3 py-2 text-sm text-white" value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))}>
              <option value="starter" className="bg-[#1F292E] text-white">Starter</option>
              <option value="professional" className="bg-[#1F292E] text-white">Professional</option>
              <option value="enterprise" className="bg-[#1F292E] text-white">Enterprise</option>
            </select>
          </div>
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Organization'}</button>
          <button type="button" className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10" onClick={onCancel}>Cancel</button>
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
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 mb-4 text-white" style={{ marginTop: 10 }}>
      <h4 className="font-bold text-sm text-white mb-3">Add User to Organization</h4>
      {err && <p style={{ color: '#FCA5A5', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label style={{ color: '#CBD5E1' }}>Email</label>
              <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white" type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-panel__field">
              <label style={{ color: '#CBD5E1' }}>Full Name</label>
              <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
            </div>
          </div>
          <div className="form-panel__field">
            <label style={{ color: '#CBD5E1' }}>Password</label>
            <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white" type="password" required value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          </div>
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Adding…' : 'Add User'}</button>
          <button type="button" className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10" onClick={onCancel}>Cancel</button>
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
    <div className="workspace-shell__inner text-white">
      <div className="page-section-header">
        <h3 style={{ color: '#FFFFFF' }}>Organizations ({orgs.length})</h3>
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

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">ID</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Name</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Slug</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Industry</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Plan</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orgs.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-white/60 italic">No organizations yet.</td></tr>
            )}
            {orgs.map(org => (
              <>
                <tr key={org.id} className="border-b border-white/10 last:border-b-0 hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3.5 align-middle text-white/80">{org.id}</td>
                  <td className="px-4 py-3.5 align-middle font-semibold text-white"><strong>{org.name}</strong></td>
                  <td className="px-4 py-3.5 align-middle" style={{ fontSize: '.84rem', color: '#CBD5E1' }}>{org.slug}</td>
                  <td className="px-4 py-3.5 align-middle text-white/85">{org.industry || '—'}</td>
                  <td className="px-4 py-3.5 align-middle text-white/85">{org.plan || '—'}</td>
                  <td className="px-4 py-3.5 align-middle">
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <Link
                        to={`/super-admin/organizations/${org.id}`}
                        className="btn-primary"
                        style={{ minHeight: 32, padding: '0 12px', fontSize: '.82rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                      >
                        Drill Down →
                      </Link>
                      <button type="button" className="rounded-xl border border-white/20 bg-white/5 text-white hover:bg-white/10 transition-colors" style={{ minHeight: 32, padding: '0 12px', fontSize: '.82rem', fontWeight: 600 }} onClick={() => toggleOrg(org.id)}>
                        {expanded === org.id ? 'Hide' : 'Quick Users'}
                      </button>
                    </div>
                  </td>
                </tr>
                {expanded === org.id && (
                  <tr key={`${org.id}-detail`}>
                    <td colSpan={6} style={{ padding: '12px 16px 16px', background: 'rgba(255,255,255,0.03)' }}>
                      <div className="org-detail-panel">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                          <h4 style={{ margin: 0, color: '#FFFFFF', fontWeight: 700 }}>Users in {org.name}</h4>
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
                          ? <p style={{ color: '#94A3B8', fontSize: '.9rem' }}>No users yet.</p>
                          : (
                            <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/[0.02]">
                              <table className="w-full border-collapse text-sm">
                                <thead>
                                  <tr className="border-b border-white/10 bg-white/5">
                                    <th className="px-4 py-2.5 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Email</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Role</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Active</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(orgUsers[org.id] ?? []).map(u => (
                                    <tr key={u.id} className="border-b border-white/10 last:border-b-0 hover:bg-white/5">
                                      <td className="px-4 py-2.5 text-white">{u.email}</td>
                                      <td className="px-4 py-2.5 text-white/80">{u.role}</td>
                                      <td className="px-4 py-2.5 text-white/80">{u.is_active ? '✓' : '✗'}</td>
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
