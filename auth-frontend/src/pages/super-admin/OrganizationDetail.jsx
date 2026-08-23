import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Building2, Users, BookOpen, Target, BarChart2, ArrowLeft } from 'lucide-react'
import apiClient from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'
import ErrorMessage from '../../components/ErrorMessage'

import Employees from '../admin/Employees'
import AdminCourses from '../admin/AdminCourses'
import AdminSimulations from '../admin/AdminSimulations'
import Reports from '../admin/Reports'

export default function OrganizationDetail() {
  const { id } = useParams()
  const orgId = Number(id)
  const [org, setOrg] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('employees') // 'employees' | 'courses' | 'simulations' | 'reports'

  useEffect(() => {
    let active = true
    apiClient.get('/orgs')
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res.data) ? res.data : []
        const found = list.find((o) => Number(o.id) === orgId)
        if (found) {
          setOrg(found)
        } else {
          setError(`Organization #${orgId} not found.`)
        }
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.detail || e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [orgId])

  if (loading) return <LoadingSpinner message="Loading organization details…" />
  if (error) return <ErrorMessage message={error} />
  if (!org) return <ErrorMessage message="Organization not found" />

  return (
    <div className="workspace-shell__inner space-y-6">
      {/* Header with Navigation */}
      <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm">
        <Link
          to="/super-admin/organizations"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/60 hover:text-ink mb-3 transition-colors"
        >
          <ArrowLeft size={14} /> Back to Organizations
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-ink/5 border border-black/10 flex items-center justify-center text-ink shrink-0">
              <Building2 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-2xl text-ink">{org.name}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 border border-amber-500/20 uppercase tracking-wider">
                  Read Only View
                </span>
              </div>
              <p className="text-xs text-ink/60 mt-0.5">
                Slug: <code className="font-mono text-ink">{org.slug}</code> • Industry: {org.industry || 'N/A'} • Plan: {org.plan || 'Starter'}
              </p>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-black/5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('employees')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors shrink-0 ${
              activeTab === 'employees'
                ? 'bg-ink text-white shadow-sm'
                : 'bg-black/5 text-ink/70 hover:bg-black/10'
            }`}
          >
            <Users size={15} /> Employees & Progress
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('courses')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors shrink-0 ${
              activeTab === 'courses'
                ? 'bg-ink text-white shadow-sm'
                : 'bg-black/5 text-ink/70 hover:bg-black/10'
            }`}
          >
            <BookOpen size={15} /> Courses
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('simulations')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors shrink-0 ${
              activeTab === 'simulations'
                ? 'bg-ink text-white shadow-sm'
                : 'bg-black/5 text-ink/70 hover:bg-black/10'
            }`}
          >
            <Target size={15} /> Simulations
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors shrink-0 ${
              activeTab === 'reports'
                ? 'bg-ink text-white shadow-sm'
                : 'bg-black/5 text-ink/70 hover:bg-black/10'
            }`}
          >
            <BarChart2 size={15} /> Reports
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm">
        {activeTab === 'employees' && (
          <Employees readOnly={true} targetOrgId={orgId} />
        )}
        {activeTab === 'courses' && (
          <AdminCourses readOnly={true} targetOrgId={orgId} />
        )}
        {activeTab === 'simulations' && (
          <AdminSimulations readOnly={true} targetOrgId={orgId} />
        )}
        {activeTab === 'reports' && (
          <Reports readOnly={true} targetOrgId={orgId} />
        )}
      </div>
    </div>
  )
}
