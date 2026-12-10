import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users, BarChart2, Target, AlertTriangle, ShieldCheck, ArrowRight } from 'lucide-react'
import apiClient from '../../api/client'
import StatCard from '../../components/StatCard'
import RiskDonut from '../../components/RiskDonut'
import Skeleton from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'

export default function AdminOverview() {
  const [summary, setSummary] = useState(null)
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchData = async (signal) => {
    setLoading(true)
    setError(null)
    try {
      const [sumRes, campRes] = await Promise.all([
        apiClient.get('/api/scoring/org-summary', { signal }),
        apiClient.get('/api/campaigns/', { signal }),
      ])
      setSummary(sumRes.data?.data)
      setCampaigns(campRes.data?.data || [])
      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      console.error('Failed to load admin overview:', err)
      setError(err.response?.data?.detail || err.message || 'Failed to load organization overview')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton shape="card" className="h-24" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton shape="card" className="h-32" />
          <Skeleton shape="card" className="h-32" />
          <Skeleton shape="card" className="h-32" />
          <Skeleton shape="card" className="h-32" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton shape="card" className="h-64" />
          <Skeleton shape="card" className="lg:col-span-2 h-64" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Admin Overview Error"
        message={error}
        onRetry={() => fetchData()}
      />
    )
  }

  const employees = summary?.employees || []
  const totalEmployees = summary?.total_employees || employees.length
  const avgScore = employees.length
    ? Math.round(employees.reduce((acc, e) => acc + (e.score || 0), 0) / employees.length)
    : 0

  const highRiskCount = employees.filter((e) => e.risk_level === 'high' || e.risk_level === 'critical').length
  const activeCampaigns = campaigns.filter((c) => c.status === 'running').length

  const counts = summary?.risk_counts || { low: 0, medium: 0, high: 0, critical: 0 }
  const orgRiskLevel = avgScore >= 80 ? 'low' : avgScore >= 60 ? 'medium' : avgScore >= 40 ? 'high' : 'critical'

  if (totalEmployees === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No Organization Members Found"
        message="Invite employees to your organization to start monitoring security scores and simulation metrics."
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="font-display font-bold text-2xl text-ink">Company Admin Portal</h2>
          <p className="text-xs text-ink/70 mt-1">
            Monitor organizational security posture, risk distribution, and training compliance.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/employees" className="btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2">
            <Users className="w-4 h-4" /> Manage Employees
          </Link>
        </div>
      </motion.div>

      {/* StatCards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Employees"
          value={totalEmployees}
          interactive
        />
        <StatCard
          label="Avg Risk Score"
          value={avgScore}
          interactive
        />
        <StatCard
          label="Active Campaigns"
          value={activeCampaigns}
          interactive
        />
        <StatCard
          label="High/Critical Risk"
          value={highRiskCount}
          interactive
        />
      </div>

      {/* Risk Donut & Distribution Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Donut Card */}
        <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center text-center space-y-4">
          <h3 className="font-bold text-sm uppercase tracking-wider text-ink/60">Overall Org Score</h3>
          <RiskDonut score={avgScore} level={orgRiskLevel} size={150} />
          <p className="text-xs text-ink/70 max-w-xs">
            Calculated across {totalEmployees} employee vulnerability scores in Acme Corp.
          </p>
        </div>

        {/* Risk Distribution Breakdown */}
        <div className="lg:col-span-2 bg-white border border-black/10 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-ink">Vulnerability Risk Distribution</h3>
            <Link to="/admin/employees" className="text-xs font-bold text-sage hover:underline">
              View All Employees →
            </Link>
          </div>

          <div className="space-y-4 pt-2">
            {[
              { level: 'low', label: 'Low Risk (Score ≥ 80)', count: counts.low, color: '#99B898' },
              { level: 'medium', label: 'Medium Risk (Score 60–79)', count: counts.medium, color: '#F59E0B' },
              { level: 'high', label: 'High Risk (Score 40–59)', count: counts.high, color: '#E84A5F' },
              { level: 'critical', label: 'Critical Risk (Score < 40)', count: counts.critical, color: '#7C3AED' },
            ].map(({ level, label, count, color }) => {
              const pct = totalEmployees ? Math.round((count / totalEmployees) * 100) : 0
              return (
                <div key={level} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">{label}</span>
                    <span className="font-bold text-ink/70">{count} employees ({pct}%)</span>
                  </div>
                  <div className="w-full h-3 bg-black/5 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
