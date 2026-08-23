import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Shield, TrendingUp, AlertTriangle, ShieldCheck, CheckCircle2 } from 'lucide-react'
import apiClient from '../../api/client'
import { useAuthStore } from '../../store/authStore'
import RiskBadge from '../../components/RiskBadge'
import Skeleton from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'
import ActivityLine from '../../components/ActivityLine'

export default function Score() {
  const user = useAuthStore((state) => state.user)
  const [scoreHistory, setScoreHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchScoreHistory = async (signal) => {
    if (!user?.id) return
    setLoading(true)
    setError(null)
    try {
      const res = await apiClient.get(`/api/scoring/user/${user.id}/history`, { signal })
      setScoreHistory(res.data?.data?.history || [])
      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      console.error('Failed to load score history:', err)
      setError(err.response?.data?.detail || err.message || 'Failed to load score history')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchScoreHistory(controller.signal)
    return () => controller.abort()
  }, [user?.id])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton shape="card" className="h-32" />
        <Skeleton shape="chart" className="h-80" />
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Score History Unavailable"
        message={error}
        onRetry={() => fetchScoreHistory()}
      />
    )
  }

  const latestScoreItem = scoreHistory[0]
  const latestScore = latestScoreItem?.score?.score
  const riskLevel = latestScoreItem?.score?.risk_level || 'low'

  // Plain-language guidance sentence per risk level
  const getGuidanceSentence = (level) => {
    switch (level) {
      case 'low':
        return 'Excellent work! Your security awareness remains strong with minimal vulnerability risk.'
      case 'medium':
        return 'Good effort! Stay vigilant when reviewing email headers and external attachments.'
      case 'high':
        return 'Caution advised. Please complete your assigned phishing training modules to improve your defense readiness.'
      case 'critical':
        return 'Immediate action required. High vulnerability risk detected; complete outstanding security training promptly.'
      default:
        return 'Maintain security awareness across all daily communication channels.'
    }
  }

  // Format chronological chart data
  const chartData = [...scoreHistory]
    .reverse()
    .map((item) => ({
      date: new Date(item.snapshot?.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: Math.round(item.score?.score ?? 0),
    }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-ink">My Security Score</h2>
        <p className="text-xs text-ink/70 mt-1">
          Monitor your vulnerability risk trends calculated by Opterio behavior analytics.
        </p>
      </div>

      {/* Current Risk Level Guidance Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-coral/10 flex items-center justify-center text-coral shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-ink/60 uppercase tracking-wider">Assessed Risk Score</div>
            <div className="flex items-center gap-3 mt-1">
              <span className="font-display font-bold text-3xl text-ink">
                {latestScore != null ? Math.round(latestScore) : '—'}
              </span>
              <RiskBadge level={riskLevel} />
            </div>
            <p className="text-xs text-ink/80 mt-2 max-w-xl">
              {getGuidanceSentence(riskLevel)}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Recharts Score History Section (or explicit EmptyState if history < 2 points) */}
      {chartData.length >= 2 ? (
        <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-lg text-ink">Score Trend Analysis</h3>
            <p className="text-xs text-ink/60">Historical performance over past assessment runs.</p>
          </div>

          <ActivityLine
            data={chartData}
            dataKey="value"
            name="Security Score"
            color="#FF847C"
            height={280}
            yDomain={[0, 100]}
          />
        </div>
      ) : (
        <div className="bg-white border border-black/10 rounded-2xl p-8 shadow-sm text-center">
          <EmptyState
            icon={TrendingUp}
            title="No Scoring History Yet"
            message="At least two scoring runs are required to generate your historical performance trend chart. Check back after your next assessment."
          />
        </div>
      )}
    </div>
  )
}
