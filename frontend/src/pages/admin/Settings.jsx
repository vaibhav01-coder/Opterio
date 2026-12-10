import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import MfaEnrollmentModal from '../../components/MfaEnrollmentModal'
import { Shield } from 'lucide-react'

export default function AdminSettings() {
  const user = useAuthStore((state) => state.user)
  const [showMfaModal, setShowMfaModal] = useState(false)
  const isMfaEnabled = Boolean(user?.mfa_enabled)

  return (
    <div className="workspace-shell__inner space-y-6">
      <div className="surface-card">
        <p className="surface-card__eyebrow">Admin settings</p>
        <h3 className="font-display font-bold text-lg text-ink">Admin Profile</h3>
        <div style={{ display: 'grid', gap: 14, marginTop: 18, maxWidth: 480 }}>
          {[
            { label: 'Email', value: user?.email },
            { label: 'Full Name', value: user?.full_name || '—' },
            { label: 'Role', value: user?.role },
            { label: 'Organization ID', value: user?.org_id ?? 'N/A' },
          ].map(({ label, value }) => (
            <div key={label} style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: '.84rem', fontWeight: 700, color: 'var(--color-muted)' }}>{label}</label>
              <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--color-surface-soft)', border: '1px solid var(--color-border)' }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="surface-card">
        <p className="surface-card__eyebrow">Security & Access</p>
        <h3 className="font-display font-bold text-lg text-ink mb-3">Two-Factor Authentication (MFA)</h3>
        <div className="p-4 bg-sage/10 border border-sage/30 rounded-xl flex items-center justify-between gap-4 max-w-lg">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-sage shrink-0" />
            <div>
              <p className="text-xs font-bold text-ink">Multi-Factor Authentication</p>
              <p className="text-[11px] text-ink/60">
                {isMfaEnabled ? 'Status: Active (TOTP Enforced)' : 'Status: Disabled'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMfaModal(true)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              isMfaEnabled
                ? 'bg-black/5 text-ink/70 hover:bg-black/10 border border-black/10'
                : 'bg-ink text-white hover:bg-black'
            }`}
          >
            {isMfaEnabled ? 'Reconfigure MFA' : 'Enable MFA'}
          </button>
        </div>
      </div>

      <MfaEnrollmentModal
        isOpen={showMfaModal}
        onClose={() => setShowMfaModal(false)}
      />
    </div>
  )
}
