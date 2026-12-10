import { NavLink, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Building2, UsersRound, SlidersHorizontal, LogOut
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'

const NAV_ITEMS = [
  { to: '/super-admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/super-admin/organizations', label: 'Organizations', icon: Building2 },
  { to: '/super-admin/platform-users', label: 'Platform Users', icon: UsersRound },
  { to: '/super-admin/system-settings', label: 'System Settings', icon: SlidersHorizontal },
]

export default function SuperAdminSidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/admin/login') }

  const initials = (user?.full_name || user?.email || 'S')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <aside className="dash-sidebar dash-sidebar--super">
      <Link to="/super-admin" className="dash-sidebar__brand">
        <div className="dash-sidebar__logo dash-sidebar__logo--super">O</div>
        <div>
          <div className="dash-sidebar__brand-name">Opterio</div>
          <div className="dash-sidebar__brand-sub">Platform Control</div>
        </div>
      </Link>

      <nav className="dash-sidebar__nav" aria-label="Super admin navigation">
        <p className="dash-sidebar__section-label">Platform</p>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `dash-sidebar__link${isActive ? ' dash-sidebar__link--active' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <span className="dash-sidebar__link-icon"><Icon size={16} strokeWidth={2} /></span>
                <span className="dash-sidebar__link-label">{label}</span>
                {isActive && (
                  <motion.span
                    layoutId="super-active-pill"
                    className="dash-sidebar__active-indicator"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="dash-sidebar__footer">
        <div className="dash-sidebar__user">
          <div className="dash-sidebar__avatar dash-sidebar__avatar--super">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="dash-sidebar__user-name">{user?.full_name || user?.email?.split('@')[0]}</div>
            <div className="dash-sidebar__user-role">Super Admin</div>
          </div>
        </div>
        <button className="dash-sidebar__logout" onClick={handleLogout} title="Sign out">
          <LogOut size={15} strokeWidth={2} />
        </button>
      </div>
    </aside>
  )
}
