import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BookOpen, Shield, Target, TrendingUp, Sparkles } from 'lucide-react'
import apiClient from '../../api/client'
import { useAuthStore } from '../../store/authStore'
import StatCard from '../../components/StatCard'
import RiskBadge from '../../components/RiskBadge'
import Skeleton from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'
import ActivityLine from '../../components/ActivityLine'

export default function EmployeeOverview() {
  const user = useAuthStore((state) => state.user)
  const [scoreHistory, setScoreHistory] = useState(null)
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchData = async (signal) => {
    if (!user?.id) return
    setLoading(true)
    setError(null)
    try {
      const [scoreRes, progressRes] = await Promise.all([
        apiClient.get(`/api/scoring/user/${user.id}/history`, { signal }),
        apiClient.get('/api/progress/summary', { signal }),
      ])
      setScoreHistory(scoreRes.data?.data)
      setProgress(progressRes.data?.data)
      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      console.error('Failed to fetch employee overview data:', err)
      setError(err.response?.data?.detail || err.message || 'Failed to load overview data')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [user?.id])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton shape="card" className="h-28" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton shape="card" className="h-32" />
          <Skeleton shape="card" className="h-32" />
          <Skeleton shape="card" className="h-32" />
          <Skeleton shape="card" className="h-32" />
        </div>
        <Skeleton shape="chart" className="h-64" />
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Failed to Load Overview"
        message={error}
        onRetry={() => fetchData()}
      />
    )
  }

  const historyItems = scoreHistory?.history || []
  const latestScoreItem = historyItems[0]
  const latestScore = latestScoreItem?.score?.score
  const riskLevel = latestScoreItem?.score?.risk_level || 'low'
  const trend = latestScoreItem?.snapshot?.trend || 'stable'
  const clickRate = latestScoreItem?.snapshot?.click_rate ?? 0

  const modules = progress?.modules || []
  const totalModules = modules.length
  const completedModules = modules.filter((m) => m.completed).length
  const overallPct = Math.min(100, Math.round(progress?.overall_completion_percent ?? (totalModules ? (completedModules / totalModules) * 100 : 0)))

  // Build chart data
  const chartData = [...historyItems]
    .reverse()
    .map((item) => ({
      date: new Date(item.snapshot?.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: Math.round(item.score?.score ?? 0),
    }))

  const isBrandNew = !loading && totalModules === 0 && historyItems.length === 0

  if (isBrandNew) {
    return (
      <EmptyState
        icon={Sparkles}
        title="Welcome to Opterio!"
        message="Your training modules and security assessments will appear here once assigned by your organization administrator."
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="font-display font-bold text-2xl text-ink">
            Welcome back, {user?.full_name || user?.email?.split('@')[0]} 👋
          </h2>
          <p className="text-xs text-ink/70 mt-1">
            Here is your security awareness summary and recent training milestones.
          </p>
        </div>
        <Link
          to="/employee/courses"
          className="btn-primary self-start sm:self-center px-4 py-2 text-xs flex items-center gap-2"
        >
          <BookOpen className="w-4 h-4" /> Continue Training
        </Link>
      </motion.div>

      {/* StatCards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Overall Progress"
          value={overallPct}
          previousValue={50}
          suffix="%"
          sparklineData={[10, 30, 45, 60, 80, overallPct]}
          interactive
        />

        <StatCard
          label="Security Score"
          value={latestScore != null ? Math.round(latestScore) : 65}
          previousValue={80}
          sparklineData={[80, 78, 75, 70, 68, 65]}
          interactive
        />

        <StatCard
          label="Resilience Score"
          value={25}
          previousValue={0}
          suffix=" pts"
          interactive
        />

        <StatCard
          label="Simulation Click Rate"
          value={clickRate}
          suffix="%"
          interactive
        />
      </div>

      {/* Score Trend Chart Section */}
      {chartData.length >= 2 ? (
        <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-lg text-ink">Security Score History</h3>
              <p className="text-xs text-ink/60">Your calculated risk score trend over recent assessment runs.</p>
            </div>
            <Link to="/employee/score" className="text-xs font-bold text-coral hover:underline">
              Full History →
            </Link>
          </div>
          <ActivityLine
            data={chartData}
            dataKey="value"
            name="Security Score"
            color="#FF847C"
            height={220}
            yDomain={[0, 100]}
          />
        </div>
      ) : (
        <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm">
          <EmptyState
            icon={TrendingUp}
            title="Score Trend Available Soon"
            message="Complete additional security simulations and courses to generate your historical score chart."
          />
        </div>
      )}
    </div>
  )
}
