import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Shield, AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react'
import apiClient from '../../api/client'
import { useAuthStore } from '../../store/authStore'
import { getDashboardForRole } from '../../components/ProtectedRoute'

export default function AuthCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const setTokensAndFetchUser = useAuthStore(state => state.setTokensAndFetchUser)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const errorParam = searchParams.get('error')
    const errorDesc = searchParams.get('error_description')
    const code = searchParams.get('code')
    const state = searchParams.get('state')

    if (errorParam) {
      setLoading(false)
      setError(
        errorParam === 'access_denied'
          ? 'Google Sign-In was cancelled by user consent.'
          : errorDesc || `OAuth Error: ${errorParam}`
      )
      return
    }

    if (!code) {
      setLoading(false)
      setError('Authorization code was missing from provider callback response.')
      return
    }

    async function handleExchange() {
      try {
        const res = await apiClient.get('/auth/google/callback', {
          params: { code, state: state || '' }
        })
        const { access_token, refresh_token } = res.data
        const user = await setTokensAndFetchUser({ access_token, refresh_token })
        navigate(getDashboardForRole(user.role), { replace: true })
      } catch (err) {
        console.error('Google Callback exchange failed:', err)
        setError(err?.response?.data?.detail || 'Failed to exchange authorization token with provider.')
      } finally {
        setLoading(false)
      }
    }

    handleExchange()
  }, [searchParams, setTokensAndFetchUser, navigate])

  return (
    <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-6 text-ink selection:bg-peach selection:text-ink">
      <div className="max-w-md w-full bg-white border border-black/10 rounded-2xl p-8 shadow-sm space-y-6 text-center">
        <div className="w-12 h-12 bg-ink text-peach rounded-2xl flex items-center justify-center font-bold mx-auto">
          <Shield size={24} />
        </div>

        {loading ? (
          <div className="space-y-3 py-6">
            <RefreshCw size={28} className="animate-spin text-ink mx-auto" />
            <h2 className="font-display font-bold text-lg text-ink">Completing Authentication</h2>
            <p className="text-xs text-ink/60">Exchanging authorization credentials with Google...</p>
          </div>
        ) : error ? (
          <div className="space-y-4 py-2">
            <div className="w-12 h-12 rounded-full bg-rose/10 text-rose flex items-center justify-center mx-auto border border-rose/20">
              <AlertTriangle size={24} />
            </div>
            <h2 className="font-display font-bold text-lg text-ink">Sign-In Cancelled or Failed</h2>
            <p className="text-xs text-rose font-bold bg-rose/10 p-3 rounded-xl border border-rose/20 leading-relaxed">
              {error}
            </p>

            <div className="pt-4 border-t border-black/5 flex flex-col gap-2">
              <Link
                to="/app/login"
                className="w-full py-2.5 rounded-xl bg-ink text-white font-bold text-xs hover:bg-black/90 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft size={14} /> Back to Sign In
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
