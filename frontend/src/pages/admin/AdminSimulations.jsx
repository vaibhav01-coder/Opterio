import { useEffect, useState } from 'react'
import ErrorMessage from '../../components/ErrorMessage'
import LoadingSpinner from '../../components/LoadingSpinner'
import apiClient from '../../api/client'

function TemplateForm({ onCreated, onCancel }) {
  const [form, setForm] = useState({ name: '', subject: '', email_body: '', sender_name: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const res = await apiClient.post('/api/simulation-templates/', form)
      onCreated(res.data?.data)
    } catch (e) { setErr(e.response?.data?.detail || e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="form-panel">
      <h4>New Simulation Template</h4>
      {err && <p style={{ color: 'var(--color-danger-text)', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label>Template Name</label>
              <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-panel__field">
              <label>Sender Name</label>
              <input value={form.sender_name} onChange={e => setForm(f => ({ ...f, sender_name: e.target.value }))} />
            </div>
          </div>
          <div className="form-panel__field">
            <label>Email Subject</label>
            <input required value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
          </div>
          <div className="form-panel__field">
            <label>Email Body</label>
            <textarea required style={{ minHeight: 120 }} value={form.email_body} onChange={e => setForm(f => ({ ...f, email_body: e.target.value }))} />
          </div>
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Create Template'}</button>
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

function CampaignForm({ templates, onCreated, onCancel }) {
  const [form, setForm] = useState({ name: '', description: '', status: 'draft', template_id: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const payload = { ...form, template_id: form.template_id ? Number(form.template_id) : null }
      const res = await apiClient.post('/api/campaigns/', payload)
      onCreated(res.data?.data)
    } catch (e) { setErr(e.response?.data?.detail || e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="form-panel">
      <h4>New Campaign</h4>
      {err && <p style={{ color: 'var(--color-danger-text)', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label>Campaign Name</label>
              <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-panel__field">
              <label>Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="running">Running</option>
              </select>
            </div>
          </div>
          <div className="form-panel__field">
            <label>Description</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          {templates.length > 0 && (
            <div className="form-panel__field">
              <label>Simulation Template (optional)</label>
              <select value={form.template_id} onChange={e => setForm(f => ({ ...f, template_id: e.target.value }))}>
                <option value="">— None —</option>
                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Campaign'}</button>
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

function SimulationForm({ campaigns, templates, onCreated, onCancel }) {
  const [form, setForm] = useState({ title: '', campaign_id: '', template_id: '', email_body: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const payload = {
        ...form,
        campaign_id: Number(form.campaign_id),
        template_id: form.template_id ? Number(form.template_id) : null,
      }
      const res = await apiClient.post('/api/simulations/', payload)
      onCreated(res.data?.data)
    } catch (e) { setErr(e.response?.data?.detail || e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="form-panel">
      <h4>New Simulation</h4>
      {err && <p style={{ color: 'var(--color-danger-text)', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label>Title</label>
              <input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-panel__field">
              <label>Campaign</label>
              <select required value={form.campaign_id} onChange={e => setForm(f => ({ ...f, campaign_id: e.target.value }))}>
                <option value="">— Select Campaign —</option>
                {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          {templates.length > 0 && (
            <div className="form-panel__field">
              <label>Template (optional — email body will be inherited)</label>
              <select value={form.template_id} onChange={e => setForm(f => ({ ...f, template_id: e.target.value }))}>
                <option value="">— None —</option>
                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
          {!form.template_id && (
            <div className="form-panel__field">
              <label>Email Body (if no template)</label>
              <textarea value={form.email_body} onChange={e => setForm(f => ({ ...f, email_body: e.target.value }))} />
            </div>
          )}
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Simulation'}</button>
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

const CAMPAIGN_STATUS_CLASSES = {
  draft: 'campaign-status campaign-status--draft',
  scheduled: 'campaign-status campaign-status--scheduled',
  running: 'campaign-status campaign-status--running',
  completed: 'campaign-status campaign-status--completed',
  sent: 'campaign-status campaign-status--sent',
}

export default function AdminSimulations({ readOnly = false, targetOrgId = null }) {
  const [campaigns, setCampaigns] = useState([])
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [panel, setPanel] = useState(null)
  const [sendStatus, setSendStatus] = useState({})

  const fetchData = async (signal) => {
    setLoading(true)
    setError('')
    try {
      const [cRes, tRes] = await Promise.all([
        apiClient.get('/api/campaigns/', { signal }),
        apiClient.get('/api/simulation-templates/', { signal }),
      ])
      const rawC = cRes.data?.data ?? []
      setCampaigns(targetOrgId ? rawC.filter((c) => Number(c.org_id) === Number(targetOrgId)) : rawC)
      setTemplates(tRes.data?.data ?? [])
      setLoading(false)
    } catch (e) {
      if (e.name === 'CanceledError' || e.code === 'ERR_CANCELED') return
      console.error('Failed to load simulations data:', e)
      setError(e.response?.data?.detail || e.message || 'Failed to load simulations and campaigns')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [targetOrgId])

  async function sendSim(simId) {
    if (readOnly) return
    setSendStatus(s => ({ ...s, [simId]: 'sending' }))
    try {
      const res = await apiClient.post(`/api/simulations/${simId}/send`, {})
      setSendStatus(s => ({ ...s, [simId]: `Sent to ${res.data?.data?.targets_created ?? 0} target(s)` }))
    } catch (e) {
      setSendStatus(s => ({ ...s, [simId]: `Error: ${e.response?.data?.detail || e.message}` }))
    }
  }

  if (loading) return <LoadingSpinner message="Loading simulations…" />
  if (error) return <ErrorMessage message={error} onRetry={() => fetchData()} />

  return (
    <div className="workspace-shell__inner">
      <div className="page-section-header">
        <h3>{readOnly ? 'Simulations & Campaigns (Read Only)' : 'Simulations & Campaigns'}</h3>
        {!readOnly && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn-secondary" onClick={() => setPanel(p => p === 'template' ? null : 'template')}>+ New Template</button>
            <button type="button" className="btn-secondary" onClick={() => setPanel(p => p === 'simulation' ? null : 'simulation')}>+ New Simulation</button>
            <button type="button" className="btn-primary" onClick={() => setPanel(p => p === 'campaign' ? null : 'campaign')}>+ New Campaign</button>
          </div>
        )}
      </div>

      {!readOnly && panel === 'template' && (
        <TemplateForm onCreated={t => { setTemplates(ts => [...ts, t]); setPanel(null) }} onCancel={() => setPanel(null)} />
      )}
      {!readOnly && panel === 'campaign' && (
        <CampaignForm templates={templates} onCreated={c => { setCampaigns(cs => [...cs, c]); setPanel(null) }} onCancel={() => setPanel(null)} />
      )}
      {!readOnly && panel === 'simulation' && (
        <SimulationForm campaigns={campaigns} templates={templates} onCreated={() => setPanel(null)} onCancel={() => setPanel(null)} />
      )}

      <div className="campaign-list">
        {campaigns.length === 0 && (
          <div className="surface-card"><p>No campaigns yet.</p></div>
        )}
        {campaigns.map(camp => (
          <div key={camp.id} className="campaign-card">
            <div className="campaign-card__header">
              <h4 className="campaign-card__name">{camp.name}</h4>
              <span className={CAMPAIGN_STATUS_CLASSES[camp.status] ?? CAMPAIGN_STATUS_CLASSES.draft}>{camp.status}</span>
            </div>
            {camp.description && <p style={{ margin: '0 0 12px', fontSize: '.9rem', color: 'var(--color-muted-strong)' }}>{camp.description}</p>}
            {(camp.simulations ?? []).length > 0 && (
              <div className="campaign-card__sims">
                <p style={{ margin: '0 0 8px', fontSize: '.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--color-muted)' }}>
                  Simulations
                </p>
                {camp.simulations.map(sim => (
                  <div key={sim.id} className="sim-row">
                    <span className="sim-row__title">{sim.title}</span>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className={CAMPAIGN_STATUS_CLASSES[sim.status] ?? CAMPAIGN_STATUS_CLASSES.draft}>{sim.status}</span>
                      {!readOnly && sim.status !== 'sent' && (
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ minHeight: 30, padding: '0 12px', fontSize: '.78rem' }}
                          disabled={sendStatus[sim.id] === 'sending'}
                          onClick={() => sendSim(sim.id)}
                        >
                          {sendStatus[sim.id] === 'sending' ? 'Sending…' : 'Send'}
                        </button>
                      )}
                      {sendStatus[sim.id] && sendStatus[sim.id] !== 'sending' && (
                        <span style={{ fontSize: '.78rem', color: 'var(--color-muted-strong)' }}>{sendStatus[sim.id]}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
