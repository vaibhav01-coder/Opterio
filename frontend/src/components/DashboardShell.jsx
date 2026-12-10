import Sidebar from './Sidebar'
import Header from './Header'
import { Link } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'

export function DashboardHeader({ title, children }) {
  return <Header title={title}>{children}</Header>
}

export function NestedNotFound() {
  return (
    <div className="p-8 text-center bg-white border border-black/10 rounded-2xl max-w-md mx-auto my-8">
      <div className="w-10 h-10 rounded-full bg-rose/10 text-rose flex items-center justify-center mx-auto mb-3">
        <AlertCircle size={20} />
      </div>
      <h3 className="font-display font-bold text-base text-ink mb-1">Page Not Found</h3>
      <p className="text-xs text-ink/60 font-normal mb-4">The requested view does not exist inside this dashboard section.</p>
    </div>
  )
}

export function TopNotFound() {
  return (
    <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-6 text-ink">
      <div className="p-8 text-center bg-white border border-black/10 rounded-2xl max-w-md w-full shadow-xs space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose/10 text-rose flex items-center justify-center mx-auto">
          <AlertCircle size={24} />
        </div>
        <h2 className="font-display font-bold text-2xl text-ink">404 - Page Not Found</h2>
        <p className="text-xs text-ink/60 font-normal leading-relaxed">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <Link to="/" className="btn-primary inline-block px-5 py-2.5 text-xs font-bold">
          Return to Home Page
        </Link>
      </div>
    </div>
  )
}

export default function DashboardShell({
  role = 'member',
  title = 'Dashboard',
  sidebarItems = [],
  headerActions,
  children,
}) {
  const isSuperAdmin = role === 'super_admin'
  const isOrgAdmin = role === 'org_admin'

  const accentColor = isSuperAdmin ? 'rose' : isOrgAdmin ? 'sage' : 'coral'

  return (
    <div className={`min-h-screen flex ${isSuperAdmin ? 'bg-[#182024] text-white' : 'bg-[#FBFBFB] text-ink'}`}>
      {/* Fixed Sidebar */}
      <Sidebar items={sidebarItems} role={role} accentColor={accentColor} />

      {/* Main Content Area (offset by responsive sidebar width) */}
      <div className="pl-0 md:pl-20 lg:pl-64 pb-20 md:pb-0 flex-1 flex flex-col min-w-0 transition-all">
        <Header title={title} isDark={isSuperAdmin}>
          {headerActions}
        </Header>
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
