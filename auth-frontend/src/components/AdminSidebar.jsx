import { NavLink, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Users, BookOpen, Target, FileBarChart, Settings, LogOut, Shield
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/employees', label: 'Employees', icon: Users },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/simulations', label: 'Simulations', icon: Target },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export default function AdminSidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/admin/login') }

  const initials = (user?.full_name || user?.email || 'A')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <aside className="dash-sidebar dash-sidebar--admin">
      <Link to="/admin" className="dash-sidebar__brand">
        <div className="dash-sidebar__logo dash-sidebar__logo--admin">O</div>
        <div>
          <div className="dash-sidebar__brand-name">Opterio</div>
          <div className="dash-sidebar__brand-sub">Admin Portal</div>
        </div>
      </Link>

      <nav className="dash-sidebar__nav" aria-label="Admin navigation">
        <p className="dash-sidebar__section-label">Operations</p>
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
                    layoutId="admin-active-pill"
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
          <div className="dash-sidebar__avatar dash-sidebar__avatar--admin">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="dash-sidebar__user-name">{user?.full_name || user?.email?.split('@')[0]}</div>
            <div className="dash-sidebar__user-role">Org Admin</div>
          </div>
        </div>
        <button className="dash-sidebar__logout" onClick={handleLogout} title="Sign out">
          <LogOut size={15} strokeWidth={2} />
        </button>
      </div>
    </aside>
  )
}
