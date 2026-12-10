import React, { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Search, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Users, ShieldAlert } from 'lucide-react'
import apiClient from '../../api/client'
import RiskBadge from '../../components/RiskBadge'
import Skeleton from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'

import { useAuthStore } from '../../store/authStore'

const PAGE_SIZE = 10

export default function Employees({ readOnly = false, targetOrgId = null }) {
  const currentUser = useAuthStore((state) => state.user)
  const [scoringSummary, setScoringSummary] = useState(null)
  const [progressSummary, setProgressSummary] = useState([])
  const [orgUsers, setOrgUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('risk') // 'risk' | 'progress' | 'users'

  // Filters & Pagination State
  const [activeFilter, setActiveFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sortField, setSortField] = useState('score')
  const [sortAsc, setSortAsc] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)

  // Debounce search input (~300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm)
      setCurrentPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const fetchData = async (signal) => {
    setLoading(true)
    setError(null)
    const orgId = targetOrgId || currentUser?.org_id || 1
    const sumUrl = targetOrgId ? `/api/scoring/org-summary?org_id=${targetOrgId}` : '/api/scoring/org-summary'
    const progUrl = targetOrgId ? `/api/progress/admin/org-summary?org_id=${targetOrgId}` : '/api/progress/admin/org-summary'
    try {
      const [scoringRes, progressRes, orgUsersRes] = await Promise.allSettled([
        apiClient.get(sumUrl, { signal }),
        apiClient.get(progUrl, { signal }),
        apiClient.get(`/orgs/${orgId}/users`, { signal }),
      ])
      if (scoringRes.status === 'fulfilled') setScoringSummary(scoringRes.value.data?.data)
      if (progressRes.status === 'fulfilled') {
        const d = progressRes.value.data?.data
        setProgressSummary(Array.isArray(d) ? d : (d?.employees || []))
      }
      if (orgUsersRes.status === 'fulfilled') {
        const u = orgUsersRes.value.data
        setOrgUsers(Array.isArray(u) ? u : (u?.data || []))
      }
      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      console.error('Failed to load employees:', err)
      setError(err.response?.data?.detail || err.message || 'Failed to load employee list')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [targetOrgId])

  const rawEmployees = scoringSummary?.employees || []
  const counts = scoringSummary?.risk_counts || { low: 0, medium: 0, high: 0, critical: 0 }

  // Filter & Sort Logic for Risk Tab
  const filteredRiskEmployees = useMemo(() => {
    return rawEmployees.filter((emp) => {
      if (activeFilter !== 'all' && emp.risk_level !== activeFilter) return false
      if (debouncedSearch) {
        const query = debouncedSearch.toLowerCase()
        const matchEmail = emp.email?.toLowerCase().includes(query)
        const matchName = emp.full_name?.toLowerCase().includes(query)
        if (!matchEmail && !matchName) return false
      }
      return true
    }).sort((a, b) => {
      let valA = a[sortField]
      let valB = b[sortField]
      if (typeof valA === 'string') valA = valA.toLowerCase()
      if (typeof valB === 'string') valB = valB.toLowerCase()
      if (valA < valB) return sortAsc ? -1 : 1
      if (valA > valB) return sortAsc ? 1 : -1
      return 0
    })
  }, [rawEmployees, activeFilter, debouncedSearch, sortField, sortAsc])

  // Filter & Sort Logic for Progress Tab
  const filteredProgressEmployees = useMemo(() => {
    const list = Array.isArray(progressSummary) ? progressSummary : []
    return list.filter((emp) => {
      if (debouncedSearch) {
        const query = debouncedSearch.toLowerCase()
        return emp.email?.toLowerCase().includes(query)
      }
      return true
    }).sort((a, b) => {
      let valA = a.overall_completion_percent ?? 0
      let valB = b.overall_completion_percent ?? 0
      return sortAsc ? valA - valB : valB - valA
    })
  }, [progressSummary, debouncedSearch, sortAsc])

  // Filter & Sort Logic for Org Users Tab
  const filteredOrgUsers = useMemo(() => {
    return (orgUsers || []).filter((u) => {
      if (debouncedSearch) {
        const query = debouncedSearch.toLowerCase()
        return u.email?.toLowerCase().includes(query)
      }
      return true
    })
  }, [orgUsers, debouncedSearch])

  const activeItems =
    activeTab === 'risk'
      ? filteredRiskEmployees
      : activeTab === 'progress'
      ? filteredProgressEmployees
      : filteredOrgUsers

  // Pagination Slice
  const totalPages = Math.ceil(activeItems.length / PAGE_SIZE) || 1
  const paginatedEmployees = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return activeItems.slice(start, start + PAGE_SIZE)
  }, [activeItems, currentPage])

  const handleSort = (field) => {
    if (sortField === field) setSortAsc(!sortAsc)
    else {
      setSortField(field)
      setSortAsc(true)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton shape="card" className="h-24" />
          <Skeleton shape="card" className="h-24" />
          <Skeleton shape="card" className="h-24" />
          <Skeleton shape="card" className="h-24" />
        </div>
        <Skeleton shape="card" className="h-96" />
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Employee Data Error"
        message={error}
        onRetry={() => fetchData()}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-ink">Employees Directory</h2>
          <p className="text-xs text-ink/70 mt-1">
            Monitor member vulnerability scoring and organizational training progress.
          </p>
        </div>

        {/* View Tabs */}
        <div className="flex gap-1 p-1 bg-black/5 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => { setActiveTab('risk'); setCurrentPage(1) }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'risk' ? 'bg-white text-ink shadow-2xs' : 'text-ink/60 hover:text-ink'
            }`}
          >
            Behavior Risk ({rawEmployees.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('progress'); setCurrentPage(1) }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'progress' ? 'bg-white text-ink shadow-2xs' : 'text-ink/60 hover:text-ink'
            }`}
          >
            Training Progress ({progressSummary.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('users'); setCurrentPage(1) }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'users' ? 'bg-white text-ink shadow-2xs' : 'text-ink/60 hover:text-ink'
            }`}
          >
            Org Users &amp; Roles ({orgUsers.length})
          </button>
        </div>
      </div>

      {activeTab === 'risk' && (
        <>
          {/* Risk Filter Cards at Top */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={() => { setActiveFilter('all'); setCurrentPage(1) }}
              className={`p-4 rounded-2xl border text-left transition-all ${
                activeFilter === 'all'
                  ? 'bg-ink text-white border-ink shadow-sm'
                  : 'bg-white border-black/10 hover:bg-black/5 text-ink'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">All Members</div>
              <div className="font-display font-bold text-2xl mt-1">{rawEmployees.length}</div>
            </button>

            {[
              { level: 'low', label: 'Low Risk', count: counts.low, badgeBg: 'bg-sage/10 text-sage border-sage/30' },
              { level: 'medium', label: 'Medium Risk', count: counts.medium, badgeBg: 'bg-amber-500/10 text-amber-600 border-amber-500/30' },
              { level: 'high', label: 'High Risk', count: counts.high, badgeBg: 'bg-rose/10 text-rose border-rose/30' },
              { level: 'critical', label: 'Critical Risk', count: counts.critical, badgeBg: 'bg-purple-600/10 text-purple-600 border-purple-600/30' },
            ].map(({ level, label, count, badgeBg }) => {
              const isActive = activeFilter === level
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => { setActiveFilter(level); setCurrentPage(1) }}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    isActive
                      ? 'bg-black/5 border-black/30 shadow-xs'
                      : 'bg-white border-black/10 hover:bg-black/5'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ink/60">{label}</div>
                  <div className="font-display font-bold text-2xl text-ink mt-1 flex items-center justify-between">
                    {count}
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${badgeBg}`}>
                      {level}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}

      {/* Main Table Panel */}
      <div className="bg-white border border-black/10 rounded-2xl overflow-hidden shadow-sm space-y-4 p-4 md:p-6">
        {/* Search bar & Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink/40 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-black/10 rounded-xl text-xs focus:outline-none focus:border-sage"
            />
          </div>
          <div className="text-xs text-ink/60 font-semibold">
            Showing {activeItems.length} members
          </div>
        </div>

        {/* Client-Side Paginated / Filtered Table */}
        {activeItems.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Matching Employees Found"
            message="No employee accounts matched your current search criteria."
          />
        ) : (
          <>
            {activeTab === 'risk' ? (
              <div className="overflow-x-auto border border-black/10 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/[0.02] border-b border-black/10 text-ink/60 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3.5 cursor-pointer hover:text-ink" onClick={() => handleSort('email')}>
                        Employee
                      </th>
                      <th className="p-3.5 cursor-pointer hover:text-ink" onClick={() => handleSort('score')}>
                        Risk Score
                      </th>
                      <th className="p-3.5">Risk Level</th>
                      <th className="p-3.5">Behavior Trend</th>
                      <th className="p-3.5">Last Scored</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 font-medium text-ink">
                    {paginatedEmployees.map((emp) => (
                      <tr key={emp.user_id} className="hover:bg-sage/5 transition-colors">
                        <td className="p-3.5">
                          <div className="font-bold text-ink">{emp.full_name || emp.email.split('@')[0]}</div>
                          <div className="text-[11px] text-ink/60">{emp.email}</div>
                        </td>
                        <td className="p-3.5 font-bold text-sm">{Math.round(emp.score)}</td>
                        <td className="p-3.5"><RiskBadge level={emp.risk_level} /></td>
                        <td className="p-3.5 capitalize font-semibold text-ink/80">{emp.trend || 'stable'}</td>
                        <td className="p-3.5 text-ink/60 text-[11px]">
                          {emp.computed_at ? new Date(emp.computed_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : activeTab === 'progress' ? (
              <div className="overflow-x-auto border border-black/10 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/[0.02] border-b border-black/10 text-ink/60 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3.5">Employee Email</th>
                      <th className="p-3.5">Course Completion %</th>
                      <th className="p-3.5">Quiz Avg Score</th>
                      <th className="p-3.5">Last Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 font-medium text-ink">
                    {paginatedEmployees.map((emp) => (
                      <tr key={emp.user_id} className="hover:bg-sage/5 transition-colors">
                        <td className="p-3.5 font-bold text-ink">{emp.email}</td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-black/10 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-coral rounded-full"
                                style={{ width: `${Math.min(emp.overall_completion_percent, 100)}%` }}
                              />
                            </div>
                            <span className="font-bold text-xs">{emp.overall_completion_percent}%</span>
                          </div>
                        </td>
                        <td className="p-3.5 font-bold">
                          {emp.quiz_avg_score != null ? `${emp.quiz_avg_score}%` : 'No quizzes yet'}
                        </td>
                        <td className="p-3.5 text-ink/60 text-[11px]">
                          {emp.last_activity_at ? new Date(emp.last_activity_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto border border-black/10 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/[0.02] border-b border-black/10 text-ink/60 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3.5">User ID</th>
                      <th className="p-3.5">Email</th>
                      <th className="p-3.5">System Role</th>
                      <th className="p-3.5">Created At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 font-medium text-ink">
                    {paginatedEmployees.map((u) => (
                      <tr key={u.id} className="hover:bg-sage/5 transition-colors">
                        <td className="p-3.5 font-mono text-[11px] text-ink/60">#{u.id}</td>
                        <td className="p-3.5 font-bold text-ink">{u.email}</td>
                        <td className="p-3.5">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            u.role === 'org_admin' || u.role === 'super_admin'
                              ? 'bg-purple-600/10 text-purple-600 border border-purple-600/20'
                              : 'bg-sage/10 text-sage border border-sage/20'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3.5 text-ink/60 text-[11px]">
                          {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Client-Side Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-black/5 text-xs">
            <div className="text-ink/60">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-black/10 rounded-lg font-bold disabled:opacity-40 hover:bg-black/5 flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-black/10 rounded-lg font-bold disabled:opacity-40 hover:bg-black/5 flex items-center gap-1"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
