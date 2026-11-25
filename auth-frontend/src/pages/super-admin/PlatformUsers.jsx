import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Users, Search, Filter, Shield, User } from 'lucide-react'
import apiClient from '../../api/client'
import { SkeletonRow } from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'

const ROLE_BADGE = {
  member: { bg: '#EFF6FF', color: '#1E40AF', label: 'Employee' },
  org_admin: { bg: '#EDE9FE', color: '#4C1D95', label: 'Org Admin' },
  super_admin: { bg: '#FEF3C7', color: '#92400E', label: 'Super Admin' },
}

export default function PlatformUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const fetchUsers = () => {
    setLoading(true)
    setError(null)
    // Backend has no flat /api/users endpoint — users are scoped per org.
    // Fetch all orgs first, then fan out to get each org's users in parallel.
    apiClient.get('/orgs')
      .then(orgsRes => {
        const orgs = Array.isArray(orgsRes.data) ? orgsRes.data : (orgsRes.data?.data || [])
        if (orgs.length === 0) { setUsers([]); return }
        return Promise.allSettled(
          orgs.map(org => apiClient.get(`/orgs/${org.id}/users`))
        ).then(results => {
          const allUsers = results
            .filter(r => r.status === 'fulfilled')
            .flatMap(r => Array.isArray(r.value.data) ? r.value.data : (r.value.data?.data || []))
          setUsers(allUsers)
        })
      })
      .catch(err => { setError(err.response?.data?.detail || err.message || 'Failed to load platform users') })
      .finally(() => { setLoading(false) })
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  if (error) {
    return (
      <ErrorState
        title="Platform Users Error"
        message={error}
        onRetry={fetchUsers}
      />
    )
  }

  const filtered = users.filter(u => {
    const matchSearch = !search ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.full_name?.toLowerCase().includes(search.toLowerCase())
    const matchRole = roleFilter === 'all' || u.role === roleFilter
    return matchSearch && matchRole
  })

  return (
    <div className="text-white">
      <div style={{ marginBottom: 24 }}>
        <h2 className="page-section-title" style={{ color: '#FFFFFF' }}>Platform Users</h2>
        <p className="page-section-sub" style={{ color: '#94A3B8' }}>All users across the platform, across all organizations.</p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
          <input
            className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 pr-4 text-sm text-white placeholder-white/45 focus:outline-none focus:border-white/40"
            style={{ paddingLeft: 36 }}
            placeholder="Search by name or email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="rounded-xl border border-white/15 bg-[#1F292E] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-white/40"
          style={{ maxWidth: 180 }}
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
        >
          <option value="all" className="bg-[#1F292E] text-white">All Roles</option>
          <option value="member" className="bg-[#1F292E] text-white">Employee</option>
          <option value="org_admin" className="bg-[#1F292E] text-white">Org Admin</option>
          <option value="super_admin" className="bg-[#1F292E] text-white">Super Admin</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">User</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Role</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Org ID</th>
              <th className="px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-white/70">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-white/10"><td colSpan={4} className="px-4 py-3"><SkeletonRow className="bg-gray-700" /></td></tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6">
                  <EmptyState Icon={Users} title="No users found" description="Try adjusting your search or filter." />
                </td>
              </tr>
            ) : (
              filtered.map((u, i) => {
                const badge = ROLE_BADGE[u.role] || ROLE_BADGE.member
                return (
                  <motion.tr
                    key={u.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b border-white/10 last:border-b-0 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-3.5 align-middle">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%',
                          background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.72rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                        }}>
                          {(u.full_name || u.email || 'U')[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#FFFFFF' }}>{u.full_name || '—'}</div>
                          <div style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600, background: badge.bg, color: badge.color }}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-middle" style={{ color: '#CBD5E1', fontSize: '0.82rem' }}>{u.org_id || '—'}</td>
                    <td className="px-4 py-3.5 align-middle">
                      <span style={{
                        padding: '3px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600,
                        background: u.is_active !== false ? '#D1FAE5' : '#FEE2E2',
                        color: u.is_active !== false ? '#065F46' : '#991B1B',
                      }}>
                        {u.is_active !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </motion.tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
