import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Building2, Users, ShieldAlert, Activity, TrendingUp, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import apiClient from '../../api/client'
import StatCard from '../../components/StatCard'
import Skeleton, { SkeletonStatRow } from '../../components/Skeleton'
import ErrorState from '../../components/ErrorState'

export default function SuperAdminOverview() {
  const [orgs, setOrgs] = useState([])
  const [totalUsers, setTotalUsers] = useState(0)
  const [threatCount, setThreatCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchData = async (signal) => {
    setLoading(true)
    setError(null)
    try {
      const [orgsRes, usersRes, threatRes] = await Promise.allSettled([
        apiClient.get('/orgs', { signal }),
        apiClient.get('/orgs/1/users', { signal }),
        apiClient.get('/api/campaigns/', { signal }),
      ])

      if (orgsRes.status === 'fulfilled') {
        const rawOrgs = orgsRes.value.data
        setOrgs(Array.isArray(rawOrgs) ? rawOrgs : (rawOrgs?.data || []))
      }

      if (usersRes.status === 'fulfilled') {
        const rawUsers = usersRes.value.data
        const uList = Array.isArray(rawUsers) ? rawUsers : (rawUsers?.data || [])
        setTotalUsers(uList.length)
      }

      if (threatRes.status === 'fulfilled') {
        const rawThreat = threatRes.value.data
        const tList = Array.isArray(rawThreat) ? rawThreat : (rawThreat?.data || [])
        setThreatCount(tList.length)
      }

      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      setError(err.response?.data?.detail || err.message || 'Failed to load platform overview')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [])

  if (error) {
    return (
      <ErrorState
        title="Platform Dashboard Error"
        message={error}
        onRetry={fetchData}
      />
    )
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    } catch (e) {
      return dateStr
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 font-display">Platform Dashboard</h2>
        <p className="text-xs text-gray-500 mt-1">Monitor all organizations and platform-level operations.</p>
      </div>

      {/* FIX 1 & 3: Loading Skeleton or Stat Cards */}
      {loading ? (
        <div className="space-y-3 mb-8">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-3/4 rounded-xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard
            label="Total Organizations"
            value={orgs?.length ?? 0}
            icon={Building2}
            color="#F59E0B"
            accent="gold"
            note="Tenants on the platform"
          />
          <StatCard
            label="Total Platform Users"
            value={totalUsers ?? 0}
            icon={Users}
            color="#F59E0B"
            accent="gold"
            note="Active accounts across orgs"
          />
          <StatCard
            label="Threat Intel Items"
            value={threatCount ?? 0}
            icon={ShieldAlert}
            color="#F59E0B"
            accent="gold"
            note="Active security simulation campaigns"
          />
        </div>
      )}

      {/* FIX 4: Recent Organizations Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">
            Recent Organizations
          </h2>
          <Link to="/super-admin/organizations" className="text-xs font-bold text-amber-600 hover:underline flex items-center gap-1">
            View all <ArrowRight size={13} />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ) : orgs?.length === 0 ? (
          <p className="text-sm text-gray-400">No organizations yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-widest text-gray-400">
                  <th className="pb-3 font-semibold">Name</th>
                  <th className="pb-3 font-semibold">Plan</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody>
                {orgs?.slice(0, 5).map((org) => (
                  <tr key={org.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 font-medium text-gray-900">
                      {org.name}
                    </td>
                    <td className="py-3">
                      <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                        {org.plan ?? 'Free'}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${org.is_active !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                        {org.is_active !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 text-gray-400">
                      {formatDate(org.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Quick Actions</h3>
        <div className="flex gap-3 flex-wrap">
          <Link to="/super-admin/organizations" className="px-4 py-2 bg-amber-500 text-white rounded-xl font-bold text-xs hover:bg-amber-600 transition-colors flex items-center gap-1.5 shadow-sm">
            <Building2 size={14} /> Manage Orgs
          </Link>
          <Link to="/super-admin/platform-users" className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl font-bold text-xs hover:bg-gray-200 transition-colors flex items-center gap-1.5">
            <Users size={14} /> Platform Users
          </Link>
          <Link to="/super-admin/system-settings" className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl font-bold text-xs hover:bg-gray-200 transition-colors">
            System Settings
          </Link>
        </div>
      </div>
    </div>
  )
}
