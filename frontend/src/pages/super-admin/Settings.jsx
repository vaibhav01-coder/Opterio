import { useState } from 'react'
import { motion } from 'framer-motion'
import { Settings, Globe, Shield, Bell } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import MfaEnrollmentModal from '../../components/MfaEnrollmentModal'

const TABS = [
  { key: 'general', label: 'General', icon: Settings },
  { key: 'security', label: 'Security', icon: Shield },
  { key: 'notifications', label: 'Notifications', icon: Bell },
]

function GeneralTab() {
  return (
    <div style={{ maxWidth: 540 }} className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/60 mb-4">Platform Configuration</p>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#CBD5E1] mb-1.5">Platform Name</label>
            <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40" defaultValue="Opterio" />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#CBD5E1] mb-1.5">Support Email</label>
            <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40" type="email" defaultValue="support@opterio.io" />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#CBD5E1] mb-1.5">Default Session Timeout (minutes)</label>
            <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40" type="number" defaultValue={60} min={15} max={480} />
          </div>
          <button type="button" className="btn-primary px-5 py-2.5 text-xs font-bold rounded-xl">Save Changes</button>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/60 mb-3">Platform Info</p>
        {[
          { label: 'API Version', value: 'v2.1.0' },
          { label: 'Environment', value: 'Production' },
          { label: 'Region', value: 'us-east-1' },
          { label: 'Uptime', value: '99.97%' },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between py-2.5 border-b border-white/10 last:border-b-0">
            <span className="text-sm text-[#94A3B8]">{label}</span>
            <span className="text-sm font-semibold text-white">{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function SecurityTab() {
  const user = useAuthStore(state => state.user)
  const [showMfaModal, setShowMfaModal] = useState(false)
  const isMfaEnabled = Boolean(user?.mfa_enabled)

  const [settings, setSettings] = useState({
    mfaRequired: false,
    sessionSingleDevice: false,
    auditLogging: true,
  })
  const toggle = k => setSettings(s => ({ ...s, [k]: !s[k] }))

  const items = [
    { key: 'mfaRequired', label: 'Require MFA for all admins', desc: 'Force org admins and super admins to use two-factor authentication.' },
    { key: 'sessionSingleDevice', label: 'Single-device sessions', desc: 'Prevent simultaneous logins from multiple devices.' },
    { key: 'auditLogging', label: 'Audit logging', desc: 'Log all administrative actions for compliance review.' },
  ]

  return (
    <div style={{ maxWidth: 540 }} className="flex flex-col gap-5">
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/60 mb-2">Personal Security</p>
        <h4 className="text-base font-bold text-white mb-3">My Account MFA</h4>
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/10">
          <div>
            <p className="m-0 font-bold text-sm text-white">Two-Factor Authenticator</p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              {isMfaEnabled ? 'Status: Active (TOTP Enabled)' : 'Status: Disabled'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMfaModal(true)}
            className="btn-primary px-4 py-2 text-xs font-bold rounded-xl"
          >
            {isMfaEnabled ? 'Reconfigure MFA' : 'Enable MFA'}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white">
        {items.map(({ key, label, desc }) => (
          <div key={key} className="flex items-start justify-between gap-4 py-4 border-b border-white/10 last:border-b-0">
            <div>
              <p className="m-0 font-semibold text-sm text-white">{label}</p>
              <p className="mt-1 text-xs text-[#94A3B8]">{desc}</p>
            </div>
            <button
              type="button"
              onClick={() => toggle(key)}
              style={{
                width: 44, height: 24, borderRadius: 12, flexShrink: 0, border: 'none', cursor: 'pointer',
                background: settings[key] ? '#E11D48' : 'rgba(255,255,255,0.2)',
                position: 'relative', transition: 'background 0.2s',
              }}
            >
              <span style={{
                position: 'absolute', top: 3, left: settings[key] ? 23 : 3,
                width: 18, height: 18, borderRadius: '50%', background: '#fff',
                transition: 'left 0.2s',
              }} />
            </button>
          </div>
        ))}
      </div>

      <MfaEnrollmentModal
        isOpen={showMfaModal}
        onClose={() => setShowMfaModal(false)}
      />
    </div>
  )
}

function NotificationsTab() {
  return (
    <div style={{ maxWidth: 540 }}>
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/60 mb-2">Platform Alerts</p>
        <p className="text-sm text-[#94A3B8]">
          Configure platform-level notifications for new organization registrations, system alerts, and compliance events.
        </p>
        <div className="mt-4 mb-4">
          <label className="block text-xs font-bold text-[#CBD5E1] mb-1.5">Alert Email Recipients</label>
          <input className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40" type="email" placeholder="admin@opterio.io" defaultValue="Vaibhav@gmail.com" />
        </div>
        <button type="button" className="btn-primary px-5 py-2.5 text-xs font-bold rounded-xl">Save</button>
      </div>
    </div>
  )
}

export default function SuperAdminSettings() {
  const [activeTab, setActiveTab] = useState('general')

  return (
    <div className="text-white">
      <div style={{ marginBottom: 24 }}>
        <h2 className="page-section-title" style={{ color: '#FFFFFF' }}>System Settings</h2>
        <p className="page-section-sub" style={{ color: '#94A3B8' }}>Global platform configuration, security controls, and notification policies.</p>
      </div>

      <div className="flex items-center gap-2 mb-6">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
              activeTab === key
                ? 'bg-white/15 text-white border border-white/20'
                : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-transparent'
            }`}
            onClick={() => setActiveTab(key)}
          >
            <Icon size={14} strokeWidth={2} /> {label}
          </button>
        ))}
      </div>

      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        {activeTab === 'general' && <GeneralTab />}
        {activeTab === 'security' && <SecurityTab />}
        {activeTab === 'notifications' && <NotificationsTab />}
      </motion.div>
    </div>
  )
}
