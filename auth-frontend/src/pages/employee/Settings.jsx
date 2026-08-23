import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Lock, Bell, Shield } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import MfaEnrollmentModal from '../../components/MfaEnrollmentModal'

const TABS = [
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'security', label: 'Security', icon: Lock },
  { key: 'notifications', label: 'Notifications', icon: Bell },
]

function ProfileTab({ user }) {
  return (
    <div className="max-w-xl space-y-4">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-2xl bg-coral flex items-center justify-center text-xl font-bold text-white shadow-sm">
          {(user?.full_name || user?.email || 'U').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </div>
        <div>
          <h3 className="font-bold text-lg text-ink">{user?.full_name || 'Employee User'}</h3>
          <p className="text-xs text-ink/60">{user?.email}</p>
        </div>
      </div>

      {[
        { label: 'Full Name', value: user?.full_name || 'Alex Morgan' },
        { label: 'Email Address', value: user?.email },
        { label: 'Role', value: user?.role },
        { label: 'Organization ID', value: user?.org_id ?? '1' },
      ].map(({ label, value }) => (
        <div key={label} className="space-y-1">
          <label className="text-xs font-bold text-ink/70 uppercase tracking-wider">{label}</label>
          <div className="p-3 bg-black/[0.02] border border-black/10 rounded-xl text-xs font-medium text-ink">
            {value}
          </div>
        </div>
      ))}
    </div>
  )
}

function SecurityTab({ user }) {
  const [showForm, setShowForm] = useState(false)
  const [showMfaModal, setShowMfaModal] = useState(false)
  const isMfaEnabled = Boolean(user?.mfa_enabled)

  return (
    <div className="max-w-xl space-y-5">
      <div className="bg-sage/10 border border-sage/30 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-sage shrink-0" />
          <div>
            <p className="text-xs font-bold text-ink">Two-Factor Authentication (MFA)</p>
            <p className="text-[11px] text-ink/60">
              {isMfaEnabled ? 'Status: Enabled (TOTP Protected)' : 'Status: Disabled'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowMfaModal(true)}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            isMfaEnabled
              ? 'bg-black/5 text-ink/70 hover:bg-black/10 border border-black/10'
              : 'bg-ink text-white hover:bg-black'
          }`}
        >
          {isMfaEnabled ? 'Reconfigure MFA' : 'Enable MFA'}
        </button>
      </div>

      {!showForm ? (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="btn-primary px-4 py-2.5 text-xs font-bold"
        >
          Change Password
        </button>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setShowForm(false) }} className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-bold text-ink/70 mb-1">Current Password</label>
            <input type="password" placeholder="••••••••" className="w-full p-2.5 border border-black/10 rounded-xl text-xs" />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink/70 mb-1">New Password</label>
            <input type="password" placeholder="Min. 8 characters" className="w-full p-2.5 border border-black/10 rounded-xl text-xs" />
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn-primary px-4 py-2 text-xs font-bold">Update Password</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-xs font-bold text-ink/60 hover:text-ink">Cancel</button>
          </div>
        </form>
      )}

      <MfaEnrollmentModal
        isOpen={showMfaModal}
        onClose={() => setShowMfaModal(false)}
      />
    </div>
  )
}

function NotificationsTab() {
  const [prefs, setPrefs] = useState({
    emailTraining: true,
    emailSimulations: true,
    browserAlerts: true,
  })
  const toggle = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }))

  const items = [
    { key: 'emailTraining', label: 'Training Reminders', desc: 'Notify when courses or lessons are assigned.' },
    { key: 'emailSimulations', label: 'Simulation Results', desc: 'Email digest for phishing simulation exercises.' },
    { key: 'browserAlerts', label: 'In-App Toasts', desc: 'Show toast notifications for live events.' },
  ]

  return (
    <div className="max-w-xl divide-y divide-black/10">
      {items.map(({ key, label, desc }) => (
        <div key={key} className="py-4 flex items-center justify-between gap-4">
          <div>
            <h4 className="font-bold text-xs text-ink">{label}</h4>
            <p className="text-[11px] text-ink/60 mt-0.5">{desc}</p>
          </div>
          <button
            type="button"
            onClick={() => toggle(key)}
            className={`w-11 h-6 rounded-full transition-colors relative ${
              prefs[key] ? 'bg-coral' : 'bg-black/20'
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                prefs[key] ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>
      ))}
    </div>
  )
}

export default function EmployeeSettings() {
  const user = useAuthStore((state) => state.user)
  const [activeTab, setActiveTab] = useState('profile')

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-ink">Account Settings</h2>
        <p className="text-xs text-ink/70 mt-1">Manage your employee profile and communication preferences.</p>
      </div>

      <div className="flex gap-2 border-b border-black/10 pb-2">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
              activeTab === key ? 'bg-coral text-white shadow-sm' : 'text-ink/60 hover:text-ink hover:bg-black/5'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm">
        {activeTab === 'profile' && <ProfileTab user={user} />}
        {activeTab === 'security' && <SecurityTab user={user} />}
        {activeTab === 'notifications' && <NotificationsTab />}
      </div>
    </div>
  )
}
