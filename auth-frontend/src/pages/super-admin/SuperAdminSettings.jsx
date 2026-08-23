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
    <div style={{ maxWidth: 520 }}>
      <div className="surface-card" style={{ marginBottom: 16 }}>
        <p className="surface-card__eyebrow">Platform Configuration</p>
        <div className="form-field">
          <label>Platform Name</label>
          <input className="form-input" defaultValue="Opterio" />
        </div>
        <div className="form-field">
          <label>Support Email</label>
          <input className="form-input" type="email" defaultValue="support@opterio.io" />
        </div>
        <div className="form-field">
          <label>Default Session Timeout (minutes)</label>
          <input className="form-input" type="number" defaultValue={60} min={15} max={480} />
        </div>
        <button className="btn-ui btn-ui--primary btn-ui--md" style={{ marginTop: 8 }}>Save Changes</button>
      </div>

      <div className="surface-card">
        <p className="surface-card__eyebrow">Platform Info</p>
        {[
          { label: 'API Version', value: 'v2.1.0' },
          { label: 'Environment', value: 'Production' },
          { label: 'Region', value: 'us-east-1' },
          { label: 'Uptime', value: '99.97%' },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)' }}>{label}</span>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{value}</span>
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
    <div style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="surface-card">
        <p className="surface-card__eyebrow">Personal Security</p>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '1rem' }}>My Account MFA</h4>
        <div style={{ display: 'flex', itemsCenter: 'center', justifyContent: 'space-between', padding: '12px', background: 'var(--color-surface-soft)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
          <div>
            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem' }}>Two-Factor Authenticator</p>
            <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-muted)' }}>
              {isMfaEnabled ? 'Status: Active (TOTP Enabled)' : 'Status: Disabled'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMfaModal(true)}
            className="btn-ui btn-ui--primary btn-ui--sm"
          >
            {isMfaEnabled ? 'Reconfigure MFA' : 'Enable MFA'}
          </button>
        </div>
      </div>

      <div>
        {items.map(({ key, label, desc }) => (
          <div key={key} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, padding: '18px 0', borderBottom: '1px solid var(--color-border)' }}>
            <div>
              <p style={{ margin: 0, fontWeight: 600, fontSize: '0.875rem' }}>{label}</p>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--color-muted)' }}>{desc}</p>
            </div>
            <button
              onClick={() => toggle(key)}
              style={{
                width: 44, height: 24, borderRadius: 12, flexShrink: 0, border: 'none', cursor: 'pointer',
                background: settings[key] ? 'var(--primary)' : 'var(--color-border)',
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
    <div style={{ maxWidth: 520 }}>
      <div className="surface-card">
        <p className="surface-card__eyebrow">Platform Alerts</p>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Configure platform-level notifications for new organization registrations, system alerts, and compliance events.
        </p>
        <div className="form-field" style={{ marginTop: 16 }}>
          <label>Alert Email Recipients</label>
          <input className="form-input" type="email" placeholder="admin@opterio.io" defaultValue="Vaibhav@gmail.com" />
        </div>
        <button className="btn-ui btn-ui--primary btn-ui--md" style={{ marginTop: 4 }}>Save</button>
      </div>
    </div>
  )
}

export default function SuperAdminSettings() {
  const [activeTab, setActiveTab] = useState('general')

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 className="page-section-title">System Settings</h2>
        <p className="page-section-sub">Global platform configuration, security controls, and notification policies.</p>
      </div>

      <div className="tab-bar">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            className={`tab-btn${activeTab === key ? ' tab-btn--active' : ''}`}
            onClick={() => setActiveTab(key)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Icon size={14} strokeWidth={2} /> {label}
            </span>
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
