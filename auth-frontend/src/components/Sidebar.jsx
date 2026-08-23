import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { Shield, LogOut, Settings, ChevronUp, User } from 'lucide-react'

export default function Sidebar({ items = [], role = 'member', accentColor = 'coral' }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, lastPortal } = useAuthStore()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuRef = useRef(null)

  // Map accentColor prop to Tailwind CSS text classes
  const getAccentTextClass = () => {
    switch (accentColor) {
      case 'sage':
        return 'text-sage'
      case 'rose':
        return 'text-rose'
      case 'coral':
      default:
        return 'text-coral'
    }
  }

  const accentText = getAccentTextClass()

  // Close user dropdown on click outside
  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleLogout = () => {
    const redirectPortal = lastPortal === 'admin' ? '/admin/login' : '/app/login'
    logout()
    navigate(redirectPortal, { replace: true })
  }

  // Get user initials for avatar
  const getInitials = () => {
    if (!user?.email) return 'OP'
    return user.email.substring(0, 2).toUpperCase()
  }

  return (
    <>
      {/* Desktop & Tablet Sidebar (Hidden on mobile) */}
      <aside className="hidden md:flex w-20 lg:w-64 bg-ink text-white min-h-screen flex-col justify-between border-r border-white/10 p-3 lg:p-4 fixed top-0 left-0 bottom-0 z-30 select-none transition-all">
        <div>
          {/* Brand Header */}
          <Link to="/" className="flex items-center gap-2.5 px-2 lg:px-3 py-3 mb-6 focus-visible:outline-2 focus-visible:outline-white rounded justify-center lg:justify-start">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center text-coral shrink-0">
              <Shield size={18} />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-white hidden lg:inline">Opterio</span>
          </Link>

          {/* Nav Items */}
          <nav className="space-y-1.5" aria-label="Sidebar Navigation">
            {items.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path) && item.path.length > 2)

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  title={item.label}
                  className={`relative flex items-center gap-3 px-3 lg:px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors justify-center lg:justify-start focus-visible:outline-2 focus-visible:outline-white ${
                    isActive
                      ? 'text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeSidebarPill"
                      className="absolute inset-0 bg-white/10 rounded-xl z-0 border border-white/10"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}

                  {Icon && (
                    <Icon
                      size={18}
                      className={`relative z-10 flex-shrink-0 ${isActive ? accentText : 'text-white/60'}`}
                    />
                  )}
                  <span className={`relative z-10 hidden lg:inline ${isActive ? accentText : ''}`}>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Bottom User Card & Dropdown Menu */}
        <div className="relative" ref={menuRef}>
          {userMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-2 bg-ink/95 border border-white/15 rounded-xl p-2 shadow-2xl z-50 backdrop-blur-xs space-y-1 w-52 lg:w-full">
              <button
                onClick={() => {
                  setUserMenuOpen(false)
                  const settingsPath = role === 'super_admin' ? '/super-admin/settings' : role === 'org_admin' ? '/admin/settings' : '/employee/settings'
                  navigate(settingsPath)
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Settings size={14} />
                <span>Account Settings</span>
              </button>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-rose hover:bg-rose/10 transition-colors"
              >
                <LogOut size={14} />
                <span>Log out</span>
              </button>
            </div>
          )}

          <button
            onClick={() => setUserMenuOpen(prev => !prev)}
            className="w-full flex items-center justify-center lg:justify-between p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-coral/20 text-coral font-bold text-xs flex items-center justify-center flex-shrink-0">
                {getInitials()}
              </div>
              <div className="text-left min-w-0 hidden lg:block">
                <div className="text-xs font-bold text-white truncate">{user?.email || 'User Account'}</div>
                <div className="text-[10px] text-white/50 uppercase tracking-wider font-normal truncate">{role}</div>
              </div>
            </div>
            <ChevronUp size={14} className={`text-white/40 transition-transform hidden lg:block ${userMenuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar (Visible on mobile screens) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-ink border-t border-white/10 z-40 flex items-center justify-around px-2 shadow-2xl">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path) && item.path.length > 2)

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-lg text-[10px] font-bold transition-colors ${
                isActive ? accentText : 'text-white/50 hover:text-white/80'
              }`}
            >
              {Icon && <Icon size={18} />}
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          )
        })}
        <button
          onClick={handleLogout}
          title="Logout"
          className="flex flex-col items-center gap-1 py-1 px-2.5 rounded-lg text-[10px] font-bold text-rose/80 hover:text-rose"
        >
          <LogOut size={18} />
          <span>Exit</span>
        </button>
      </div>
    </>
  )
}
