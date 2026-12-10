import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { parseApiError } from '../../utils/parseApiError'
import { getDashboardForRole } from '../../components/ProtectedRoute'
import { User, Lock, Mail, AlertCircle, Key, Shield, ArrowLeft, Eye, EyeOff } from 'lucide-react'
import apiClient from '../../api/client'

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export default function EmployeeLogin() {
  useEffect(() => {
    useAuthStore.getState().setLastPortal('/app/login')
  }, [])

  const [bannerError, setBannerError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // MFA Step-Up state
  const [mfaRequired, setMfaRequired] = useState(false)
  const [mfaCredentials, setMfaCredentials] = useState({ email: '', password: '' })
  const [totpCode, setTotpCode] = useState('')

  const loginAction = useAuthStore(state => state.login)
  const mfaLoginAction = useAuthStore(state => state.mfaLogin)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm({
    mode: 'onChange',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const handleGoogleLogin = async () => {
    setBannerError(null)
    setLoading(true)
    try {
      const res = await apiClient.get('/auth/google/login')
      if (res.data?.authorization_url) {
        window.location.href = res.data.authorization_url
      } else {
        setBannerError('OAuth authorization URL was not returned by server.')
      }
    } catch (err) {
      console.error('Google OAuth init error:', err)
      const globalError = parseApiError(err)
      setBannerError(globalError || 'Failed to initialize Google Sign-In redirect.')
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data) => {
    setBannerError(null)
    setLoading(true)
    try {
      const user = await loginAction({
        email: data.email,
        password: data.password,
        portal: 'app',
      })
      navigate(getDashboardForRole(user.role), { replace: true })
    } catch (err) {
      const detail = err?.response?.data?.detail || ''
      if (detail.toLowerCase().includes('mfa') || detail.toLowerCase().includes('totp') || detail.toLowerCase().includes('2fa')) {
        // MFA step-up required
        setMfaCredentials({ email: data.email, password: data.password })
        setMfaRequired(true)
      } else {
        const globalError = parseApiError(err, setError)
        if (globalError) {
          setBannerError(globalError)
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const handleMfaSubmit = async (e) => {
    e.preventDefault()
    if (!totpCode.trim()) return

    setBannerError(null)
    setLoading(true)
    try {
      const user = await mfaLoginAction({
        email: mfaCredentials.email,
        password: mfaCredentials.password,
        totp_code: totpCode.trim(),
        portal: 'app',
      })
      navigate(getDashboardForRole(user.role), { replace: true })
    } catch (err) {
      setBannerError(err?.response?.data?.detail || 'Invalid 6-digit TOTP authentication code.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-6 text-ink selection:bg-peach selection:text-ink">
      <div className="max-w-md w-full bg-white border border-black/10 rounded-2xl p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-coral text-ink rounded-xl flex items-center justify-center font-bold">
            <User size={20} />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-ink">Training App</h1>
            <p className="text-xs text-ink/60 font-normal">Opterio Security Awareness</p>
          </div>
        </div>

        {/* Dynamic banner */}
        <div aria-live="polite">
          {bannerError && (
            <div className="mb-6 p-4 rounded-xl bg-rose/10 border border-rose/20 text-rose text-sm flex items-start gap-2.5 font-bold">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <span>{bannerError}</span>
            </div>
          )}
        </div>

        {/* Quick Fill Demo Accounts */}
        <div className="mb-6 p-3 bg-[#F5F5F0] border border-black/10 rounded-xl">
          <div className="text-[11px] font-bold text-ink/70 uppercase tracking-wider mb-2">⚡ Quick Fill Demo Accounts</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setValue('email', 'employee@acme.com', { shouldValidate: true })
                setValue('password', 'Employee123!', { shouldValidate: true })
                clearErrors()
              }}
              className="py-2 px-3 bg-white border border-black/15 text-ink font-bold text-xs rounded-lg hover:bg-black/5 transition-colors text-center"
            >
              👤 Employee
            </button>
            <button
              type="button"
              onClick={() => {
                setValue('email', 'super@opterio.com', { shouldValidate: true })
                setValue('password', 'Super123!', { shouldValidate: true })
                clearErrors()
              }}
              className="py-2 px-3 bg-ink text-peach font-bold text-xs rounded-lg hover:bg-black/90 transition-colors text-center"
            >
              👑 Super Admin
            </button>
          </div>
        </div>

        {mfaRequired ? (
          /* MFA Step-Up Challenge Form */
          <form onSubmit={handleMfaSubmit} className="space-y-4">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-ink/80 flex items-start gap-2.5">
              <Shield size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-ink">MFA Step-Up Challenge</span>
                Enter the 6-digit code from your authenticator app (or single-use backup code).
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1.5 uppercase tracking-wider">
                Authenticator / Backup Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="000000"
                  autoFocus
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FBFBFB] border border-black/15 rounded-xl text-sm font-mono tracking-wider font-bold text-ink focus:outline-none focus:border-ink transition-colors"
                />
                <Key size={16} className="absolute left-3.5 top-3 text-ink/40" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !totpCode.trim()}
              className="w-full py-3 rounded-xl bg-ink text-white font-bold text-sm hover:bg-black/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? 'Verifying MFA Code...' : 'Complete Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setMfaRequired(false)}
              className="w-full py-2 text-xs font-bold text-ink/60 hover:text-ink flex items-center justify-center gap-1.5"
            >
              <ArrowLeft size={14} /> Back to email & password
            </button>
          </form>
        ) : (
          /* Standard Login Form */
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-black/15 bg-white text-ink font-bold text-xs hover:bg-black/5 transition-colors flex items-center justify-center gap-2.5 shadow-2xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.29v3.15C3.26 21.3 7.31 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.29C.47 8.21 0 10.05 0 12s.47 3.79 1.29 5.42l3.99-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.58l3.99 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-black/10" />
              <span className="text-[11px] font-bold text-ink/40 uppercase tracking-wider">or sign in with email</span>
              <div className="flex-1 h-px bg-black/10" />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1.5 uppercase tracking-wider">
                Work Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  {...register('email')}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FBFBFB] border border-black/15 rounded-xl text-sm text-ink focus:outline-none focus:border-ink transition-colors font-normal"
                />
                <Mail size={16} className="absolute left-3.5 top-3 text-ink/40" />
              </div>
              <div aria-live="polite">
                {errors.email && (
                  <p className="mt-1 text-xs text-rose font-bold">{errors.email.message}</p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-ink uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-rose hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••"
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
              <div aria-live="polite">
                {errors.password && (
                  <p className="mt-1 text-xs text-rose font-bold">{errors.password.message}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-ink text-white font-bold text-sm hover:bg-black/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                'Sign In to Training App'
              )}
            </button>
          </form>
        )}

        <div className="mt-6 pt-6 border-t border-black/5 text-center text-xs text-ink/60 font-normal">
          Security Administrator?{' '}
          <Link to="/admin/login" className="font-bold text-ink hover:underline">
            Go to Admin Portal
          </Link>
        </div>
      </div>
    </div>
  )
}
