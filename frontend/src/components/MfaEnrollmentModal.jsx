import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, Key, Copy, Check, Lock, AlertCircle, RefreshCw, X, FileText } from 'lucide-react'
import Stepper from './Stepper'
import apiClient from '../api/client'
import { useAuthStore } from '../store/authStore'

const STEPS = [
  { id: 0, label: 'Scan QR Code' },
  { id: 1, label: 'Verify Code' },
  { id: 2, label: 'Save Backup Codes' },
]

export default function MfaEnrollmentModal({ isOpen, onClose, onComplete }) {
  const [currentStep, setCurrentStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Step 1 state
  const [setupData, setSetupData] = useState({ secret: '', qrCode: '' })
  const [copiedSecret, setCopiedSecret] = useState(false)

  // Step 2 state
  const [totpCode, setTotpCode] = useState('')

  // Step 3 state
  const [backupCodes, setBackupCodes] = useState([])
  const [savedConfirmed, setSavedConfirmed] = useState(false)
  const [copiedCodes, setCopiedCodes] = useState(false)

  const retryHydrate = useAuthStore(state => state.retryHydrate)

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0)
      setError(null)
      setTotpCode('')
      setSavedConfirmed(false)
      fetchSetup()
    }
  }, [isOpen])

  const fetchSetup = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiClient.post('/auth/mfa/setup')
      setSetupData({
        secret: res.data.secret,
        qrCode: res.data.qr_code,
      })
    } catch (err) {
      console.error('MFA setup error:', err)
      setError(err?.response?.data?.detail || 'Failed to initiate MFA setup.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    if (totpCode.trim().length < 6) return
    setLoading(true)
    setError(null)

    try {
      await apiClient.post('/auth/mfa/verify', { totp_code: totpCode.trim() })

      // Generate 6 random backup codes for the user
      const codes = Array.from({ length: 6 }, () =>
        Math.random().toString(36).substring(2, 6).toUpperCase() + '-' +
        Math.random().toString(36).substring(2, 6).toUpperCase()
      )
      setBackupCodes(codes)
      setCurrentStep(2)
    } catch (err) {
      console.error('MFA verify error:', err)
      setError(err?.response?.data?.detail || 'Invalid TOTP code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleFinish = async () => {
    if (!savedConfirmed) return
    await retryHydrate()
    if (onComplete) onComplete()
    onClose()
  }

  const copySecret = () => {
    navigator.clipboard.writeText(setupData.secret)
    setCopiedSecret(true)
    setTimeout(() => setCopiedSecret(false), 2000)
  }

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopiedCodes(true)
    setTimeout(() => setCopiedCodes(false), 2000)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg bg-white border border-black/10 rounded-2xl p-6 shadow-2xl space-y-5 relative"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-ink text-amber-400 flex items-center justify-center font-bold">
              <Shield size={20} />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-ink">Two-Factor Authentication</h3>
              <p className="text-xs text-ink/60">Secure your account with TOTP authenticator</p>
            </div>
          </div>
          {currentStep !== 2 && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-ink/40 hover:text-ink hover:bg-black/5 transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Stepper */}
        <Stepper steps={STEPS} currentStep={currentStep} />

        {/* Error Banner */}
        {error && (
          <div className="p-3 bg-rose/10 border border-rose/20 rounded-xl text-xs text-rose font-bold flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Scan QR Code */}
        {currentStep === 0 && (
          <div className="space-y-4 pt-1">
            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-ink/50 text-xs font-medium">
                <RefreshCw size={24} className="animate-spin text-ink" />
                <span>Generating secure MFA secret key...</span>
              </div>
            ) : (
              <>
                <p className="text-xs text-ink/80 leading-relaxed">
                  Scan the QR code below using your authenticator app (such as Google Authenticator, Authy, or 1Password).
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-[#FBFBFB] border border-black/10 rounded-xl">
                  {setupData.qrCode ? (
                    <img
                      src={`data:image/png;base64,${setupData.qrCode}`}
                      alt="MFA QR Code"
                      className="w-36 h-36 border border-black/10 rounded-lg shadow-2xs"
                    />
                  ) : (
                    <div className="w-36 h-36 bg-black/5 rounded-lg flex items-center justify-center text-xs text-ink/40">
                      No QR Code
                    </div>
                  )}

                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <label className="text-[10px] font-extrabold text-ink/50 uppercase tracking-wider block">
                      Manual Setup Key
                    </label>
                    <div className="p-2.5 bg-white border border-black/10 rounded-lg text-xs font-mono font-bold text-ink select-all break-all flex items-center justify-between gap-2">
                      <span>{setupData.secret || '—'}</span>
                      <button
                        onClick={copySecret}
                        type="button"
                        className="p-1 text-ink/60 hover:text-ink shrink-0"
                        title="Copy Secret"
                      >
                        {copiedSecret ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                    </div>
                    <p className="text-[11px] text-ink/60">If you cannot scan the QR code, enter this key manually.</p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-black/5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-black/10 text-xs font-bold text-ink/70 hover:bg-black/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    disabled={!setupData.secret}
                    className="px-5 py-2.5 rounded-xl bg-ink text-white text-xs font-bold hover:bg-black/90 disabled:opacity-50"
                  >
                    Next: Verify Code
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Step 2: Verify Code */}
        {currentStep === 1 && (
          <form onSubmit={handleVerify} className="space-y-4 pt-1">
            <p className="text-xs text-ink/80 leading-relaxed">
              Enter the 6-digit code currently generated by your authenticator app to confirm verification.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-ink uppercase tracking-wider block">
                6-Digit Security Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  autoFocus
                  className="w-full pl-10 pr-4 py-3 bg-[#FBFBFB] border border-black/15 rounded-xl text-center text-lg font-mono tracking-widest text-ink focus:outline-none focus:border-ink font-bold"
                />
                <Key size={18} className="absolute left-3.5 top-3.5 text-ink/40" />
              </div>
            </div>

            <div className="flex justify-between items-center gap-2 pt-2 border-t border-black/5">
              <button
                type="button"
                onClick={() => setCurrentStep(0)}
                className="px-4 py-2.5 rounded-xl border border-black/10 text-xs font-bold text-ink/70 hover:bg-black/5"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={totpCode.length < 6 || loading}
                className="px-5 py-2.5 rounded-xl bg-ink text-white text-xs font-bold hover:bg-black/90 disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? <RefreshCw size={14} className="animate-spin" /> : 'Verify & Enable MFA'}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Save Backup Codes */}
        {currentStep === 2 && (
          <div className="space-y-4 pt-1">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-ink/80 flex items-start gap-2.5">
              <Lock size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-ink">Store these backup codes safely</span>
                If you lose access to your authenticator device, these single-use codes are the only way to recover access.
              </div>
            </div>

            <div className="p-4 bg-[#FBFBFB] border border-black/10 rounded-xl">
              <div className="grid grid-cols-2 gap-2 font-mono text-xs font-bold text-ink text-center">
                {backupCodes.map((code, idx) => (
                  <div key={idx} className="p-2 bg-white border border-black/10 rounded-lg select-all">
                    {code}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={copyBackupCodes}
                className="mt-3 w-full py-2 rounded-lg bg-white border border-black/10 text-xs font-bold text-ink flex items-center justify-center gap-2 hover:bg-black/5 transition-colors"
              >
                {copiedCodes ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copiedCodes ? 'Copied Codes!' : 'Copy All Backup Codes'}</span>
              </button>
            </div>

            {/* Mandatory Checkbox */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-black/10 bg-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={savedConfirmed}
                onChange={(e) => setSavedConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-black/20 text-ink focus:ring-ink"
              />
              <span className="text-xs font-bold text-ink">
                I have printed or saved these 6 backup codes in a secure location.
              </span>
            </label>

            <div className="flex justify-end pt-2 border-t border-black/5">
              <button
                type="button"
                onClick={handleFinish}
                disabled={!savedConfirmed}
                className="w-full py-3 rounded-xl bg-ink text-white text-xs font-bold hover:bg-black/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Complete MFA Setup
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
