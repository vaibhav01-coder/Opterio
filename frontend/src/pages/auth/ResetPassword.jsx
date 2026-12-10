import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Shield, Lock, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react'
import apiClient from '../../api/client'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!token) {
      setError('Missing or invalid reset token. Please request a new password reset link.')
      return
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please verify both fields.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await apiClient.post('/auth/reset-password', {
        token,
        new_password: newPassword,
      })
      setSuccess(true)
    } catch (err) {
      console.error('Password reset error:', err)
      setError(err?.response?.data?.detail || 'Invalid or expired password reset token.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-6 text-ink selection:bg-peach selection:text-ink">
      <div className="max-w-md w-full bg-white border border-black/10 rounded-2xl p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-ink text-peach rounded-xl flex items-center justify-center font-bold">
            <Shield size={20} />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-ink">Set New Password</h1>
            <p className="text-xs text-ink/60 font-normal">Opterio Account Recovery</p>
          </div>
        </div>

        {success ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="font-display font-bold text-lg text-ink">Password Updated!</h2>
            <p className="text-xs text-ink/70 leading-relaxed">
              Your password has been successfully reset. You can now sign in with your new credentials.
            </p>

            <div className="pt-4 border-t border-black/5">
              <Link
                to="/app/login"
                className="w-full py-3 rounded-xl bg-ink text-white font-bold text-sm hover:bg-black/90 inline-block text-center transition-colors"
              >
                Sign In Now
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!token && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-700 font-bold">
                ⚠️ No reset token provided in URL. If you received an email, ensure you click the full reset link.
              </div>
            )}

            {error && (
              <div className="p-3 bg-rose/10 border border-rose/20 rounded-xl text-xs text-rose font-bold flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-ink mb-1.5 uppercase tracking-wider">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  required
                  className="w-full pl-10 pr-10 py-2.5 bg-[#FBFBFB] border border-black/15 rounded-xl text-sm text-ink focus:outline-none focus:border-ink transition-colors font-normal"
                />
                <Lock size={16} className="absolute left-3.5 top-3 text-ink/40" />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-2.5 p-1 text-ink/40 hover:text-ink transition-colors focus:outline-none"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1.5 uppercase tracking-wider">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 bg-[#FBFBFB] border border-black/15 rounded-xl text-sm text-ink focus:outline-none focus:border-ink transition-colors font-normal"
                />
                <Lock size={16} className="absolute left-3.5 top-3 text-ink/40" />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-2.5 p-1 text-ink/40 hover:text-ink transition-colors focus:outline-none"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !newPassword || !confirmPassword || !token}
              className="w-full py-3 rounded-xl bg-ink text-white font-bold text-sm hover:bg-black/90 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Resetting Password...' : 'Reset Password'}
            </button>

            <div className="pt-4 border-t border-black/5 text-center">
              <Link
                to="/app/login"
                className="text-xs font-bold text-ink/70 hover:text-ink hover:underline"
              >
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
