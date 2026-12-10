import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Shield, Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react'
import apiClient from '../../api/client'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    setError(null)
    try {
      await apiClient.post('/auth/forgot-password', { email: email.trim() })
    } catch (err) {
      // Intentionally suppressed to prevent account enumeration
    } finally {
      setLoading(false)
      // Always show generic message to prevent account enumeration
      setSubmitted(true)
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
            <h1 className="font-display font-bold text-xl text-ink">Reset Password</h1>
            <p className="text-xs text-ink/60 font-normal">Opterio Security Access</p>
          </div>
        </div>

        {submitted ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="font-display font-bold text-lg text-ink">Request Submitted</h2>
            <p className="text-xs text-ink/70 leading-relaxed max-w-xs mx-auto">
              If that email is registered in our system, you will receive a password reset link shortly.
            </p>

            <div className="pt-4 border-t border-black/5">
              <Link
                to="/app/login"
                className="inline-flex items-center gap-2 text-xs font-bold text-ink hover:underline"
              >
                <ArrowLeft size={14} /> Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-ink/70 leading-relaxed">
              Enter your work email address below. We'll send you instructions and a link to reset your account password.
            </p>

            {error && (
              <div className="p-3 bg-rose/10 border border-rose/20 rounded-xl text-xs text-rose font-bold flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-ink mb-1.5 uppercase tracking-wider">
                Work Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FBFBFB] border border-black/15 rounded-xl text-sm text-ink focus:outline-none focus:border-ink transition-colors font-normal"
                />
                <Mail size={16} className="absolute left-3.5 top-3 text-ink/40" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full py-3 rounded-xl bg-ink text-white font-bold text-sm hover:bg-black/90 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Sending link...' : 'Send Reset Link'}
            </button>

            <div className="pt-4 border-t border-black/5 text-center">
              <Link
                to="/app/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/70 hover:text-ink hover:underline"
              >
                <ArrowLeft size={14} /> Return to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
