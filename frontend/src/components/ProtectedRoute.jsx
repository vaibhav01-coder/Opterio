import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { RefreshCw, WifiOff } from 'lucide-react'

export function getDashboardForRole(role) {
  switch (role) {
    case 'super_admin':
      return '/super-admin'
    case 'org_admin':
      return '/admin'
    case 'member':
    default:
      return '/employee'
  }
}

export default function ProtectedRoute({ allowedRoles = [] }) {
  const { user, token, isHydrating, hydrateError, retryHydrate } = useAuthStore()

  // 1. Server unreachable screen during hydration
  if (hydrateError === 'network') {
    return (
      <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white border border-black/10 rounded-2xl p-8 shadow-sm">
          <div className="w-14 h-14 bg-amber-500/10 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <WifiOff size={28} />
          </div>
          <h2 className="font-display font-bold text-2xl text-ink mb-2">Can't reach the server</h2>
          <p className="text-ink/70 text-sm mb-6">
            Please check your network connection or verify that the server is running.
          </p>
          <button
            onClick={retryHydrate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ink text-white font-semibold text-sm hover:bg-black/90 transition-colors"
          >
            <RefreshCw size={16} />
            Retry Connection
          </button>
        </div>
      </div>
    )
  }

  // 2. Authorized user check - if user & token exist, render dashboard immediately!
  if (user && token) {
    const rolesArray = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles]
    if (rolesArray.length > 0 && !rolesArray.includes(user.role)) {
      return <Navigate to={getDashboardForRole(user.role)} replace />
    }
    return <Outlet />
  }

  // 3. Loading state while reading localStorage & verifying session
  if (isHydrating && token) {
    return (
      <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-ink/20 border-t-ink rounded-full animate-spin" />
          <span className="text-sm font-medium text-ink/70">Restoring session...</span>
        </div>
      </div>
    )
  }

  // 4. Not logged in -> redirect to portal based on expected roles
  const isForbiddenAdmin = allowedRoles.includes('org_admin') || allowedRoles.includes('super_admin')
  const redirectPath = isForbiddenAdmin ? '/admin/login' : '/app/login'
  return <Navigate to={redirectPath} replace />
}

/**
 * PublicOnlyRoute: Guards login/register pages.
 * If user is already authenticated, redirects straight to their role's dashboard.
 */
export function PublicOnlyRoute() {
  const { user, token, isHydrating } = useAuthStore()

  if (user && token) {
    return <Navigate to={getDashboardForRole(user.role)} replace />
  }

  if (isHydrating && token) {
    return (
      <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-ink/20 border-t-ink rounded-full animate-spin" />
      </div>
    )
  }

  return <Outlet />
}
