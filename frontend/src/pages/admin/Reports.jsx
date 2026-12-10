import { useEffect, useState } from 'react'
import ErrorMessage from '../../components/ErrorMessage'
import LoadingSpinner from '../../components/LoadingSpinner'
import apiClient from '../../api/client'

const today = new Date().toISOString().slice(0, 10)
const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

function GenerateForm({ campaigns, onGenerated, onCancel }) {
  const [form, setForm] = useState({
    report_type: 'company',
    period_start: monthAgo + 'T00:00:00',
    period_end: today + 'T23:59:59',
    user_id: '',
    campaign_id: '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault(); setSaving(true); setErr('')
    try {
      const payload = {
        report_type: form.report_type,
        period_start: form.period_start,
        period_end: form.period_end,
        ...(form.report_type === 'employee' && form.user_id ? { user_id: Number(form.user_id) } : {}),
        ...(form.report_type === 'campaign' && form.campaign_id ? { campaign_id: Number(form.campaign_id) } : {}),
      }
      const res = await apiClient.post('/api/reports/generate', payload)
      onGenerated(res.data?.data)
    } catch (e) { setErr(e.response?.data?.detail || e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="form-panel">
      <h4>Generate Report</h4>
      {err && <p style={{ color: 'var(--color-danger-text)', marginBottom: 12 }}>{err}</p>}
      <form onSubmit={submit}>
        <div className="form-panel__grid">
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label>Report Type</label>
              <select value={form.report_type} onChange={e => setForm(f => ({ ...f, report_type: e.target.value }))}>
                <option value="company">Company</option>
                <option value="employee">Employee</option>
                <option value="campaign">Campaign</option>
              </select>
            </div>
            {form.report_type === 'employee' && (
              <div className="form-panel__field">
                <label>User ID</label>
                <input type="number" required value={form.user_id} onChange={e => setForm(f => ({ ...f, user_id: e.target.value }))} />
              </div>
            )}
            {form.report_type === 'campaign' && (
              <div className="form-panel__field">
                <label>Campaign</label>
                <select required value={form.campaign_id} onChange={e => setForm(f => ({ ...f, campaign_id: e.target.value }))}>
                  <option value="">— Select —</option>
                  {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="form-panel__row">
            <div className="form-panel__field">
              <label>Period Start</label>
              <input type="datetime-local" value={form.period_start.slice(0, 16)} onChange={e => setForm(f => ({ ...f, period_start: e.target.value + ':00' }))} />
            </div>
            <div className="form-panel__field">
              <label>Period End</label>
              <input type="datetime-local" value={form.period_end.slice(0, 16)} onChange={e => setForm(f => ({ ...f, period_end: e.target.value + ':59' }))} />
            </div>
          </div>
        </div>
        <div className="form-panel__actions">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Generating…' : 'Generate Report'}</button>
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

function ReportDetail({ report, onBack }) {
  return (
    <div>
      <div className="page-section-header">
        <div>
          <button type="button" className="btn-secondary" onClick={onBack} style={{ marginBottom: 12 }}>← All Reports</button>
          <h3 style={{ margin: 0 }}>{report.report_type?.charAt(0).toUpperCase() + report.report_type?.slice(1)} Report</h3>
          <p style={{ margin: '4px 0 0', fontSize: '.84rem', color: 'var(--color-muted)' }}>
            Generated {new Date(report.created_at).toLocaleString()}
          </p>
        </div>
      </div>
      <div className="report-detail-view">
        {(report.sections ?? []).map(section => (
          <div key={section.id} className="report-section-block">
            <h4>{section.title}</h4>
            <div className="report-metrics-row">
              {(section.metrics ?? []).map(m => (
                <div key={m.id} className="report-metric">
                  <div className="report-metric__value">{m.value_text ?? (m.value != null ? m.value : '—')}</div>
                  <div className="report-metric__label">{m.label}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
        {(!report.sections || report.sections.length === 0) && (
          <div className="surface-card"><p>No sections in this report.</p></div>
        )}
      </div>
    </div>
  )
}

export default function Reports({ readOnly = false, targetOrgId = null }) {
  const [reports, setReports] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState(null)
  const [scoring, setScoring] = useState(false)
  const [scoreMsg, setScoreMsg] = useState('')

  const fetchData = async (signal) => {
    setLoading(true)
    setError('')
    try {
      const [rRes, cRes] = await Promise.all([
        apiClient.get('/api/reports/', { signal }),
        apiClient.get('/api/campaigns/', { signal }),
      ])
      const rawR = rRes.data?.data ?? []
      setReports(targetOrgId ? rawR.filter((r) => Number(r.org_id) === Number(targetOrgId)) : rawR)
      setCampaigns(cRes.data?.data ?? [])
      setLoading(false)
    } catch (e) {
      if (e.name === 'CanceledError' || e.code === 'ERR_CANCELED') return
      console.error('Failed to load reports data:', e)
      setError(e.response?.data?.detail || e.message || 'Failed to load reports and campaigns')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [targetOrgId])

  async function runScoring() {
    if (readOnly) return
    setScoring(true); setScoreMsg('')
    const now = new Date()
    const monthBack = new Date(now - 30 * 24 * 60 * 60 * 1000)
    try {
      const res = await apiClient.post('/api/scoring/run', {
        period_start: monthBack.toISOString().replace('Z', ''),
        period_end: now.toISOString().replace('Z', ''),
      })
      setScoreMsg(`✓ Scoring run completed — ${res.data?.data?.vulnerability_scores?.length ?? 0} score(s) calculated`)
    } catch (e) { setScoreMsg(`Error: ${e.response?.data?.detail || e.message}`) }
    finally { setScoring(false) }
  }

  if (loading) return <LoadingSpinner message="Loading reports…" />
  if (error) return <ErrorMessage message={error} onRetry={() => fetchData()} />

  if (selected) {
    return (
      <div className="workspace-shell__inner">
        <ReportDetail report={selected} onBack={() => setSelected(null)} />
      </div>
    )
  }

  return (
    <div className="workspace-shell__inner">
      <div className="page-section-header">
        <h3>{readOnly ? 'Reports (Read Only)' : `Reports (${reports.length})`}</h3>
        {!readOnly && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {scoreMsg && <span style={{ fontSize: '.84rem', color: 'var(--color-muted-strong)' }}>{scoreMsg}</span>}
            <button type="button" className="btn-secondary" onClick={runScoring} disabled={scoring}>
              {scoring ? 'Running…' : '⚡ Run Scoring Now'}
            </button>
            <button type="button" className="btn-primary" onClick={() => setShowForm(s => !s)}>
              {showForm ? 'Cancel' : '+ Generate Report'}
            </button>
          </div>
        )}
      </div>

      {!readOnly && showForm && (
        <GenerateForm
          campaigns={campaigns}
          onGenerated={r => { setReports(rs => [r, ...rs]); setShowForm(false); setSelected(r) }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div className="report-list">
        {reports.length === 0 && !showForm && (
          <div className="surface-card"><p>No reports yet. Generate one above.</p></div>
        )}
        {reports.map(r => (
          <div key={r.id} className="report-card" onClick={() => setSelected(r)}>
            <div className="report-card__header">
              <span className="report-card__type">{r.report_type}</span>
              <span className="report-card__date">{new Date(r.created_at).toLocaleDateString()}</span>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: '.9rem', color: 'var(--color-muted-strong)' }}>
              Period: {new Date(r.period_start).toLocaleDateString()} — {new Date(r.period_end).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
