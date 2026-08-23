import { NavLink, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  BookOpen, BarChart2, Target, Settings, LogOut, Shield, Bot
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'

const NAV_ITEMS = [
  { to: '/employee', label: 'Overview', icon: BarChart2, end: true },
  { to: '/employee/courses', label: 'My Courses', icon: BookOpen },
  { to: '/employee/simulations', label: 'Simulations', icon: Target },
  { to: '/employee/score', label: 'My Score', icon: Shield },
  { to: '/employee/assistant', label: 'Sentinel AI', icon: Bot },
  { to: '/employee/settings', label: 'Settings', icon: Settings },
]

export default function EmployeeSidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/app/login') }

  const initials = (user?.full_name || user?.email || 'U')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <aside className="dash-sidebar dash-sidebar--employee">
      {/* Brand */}
      <Link to="/employee" className="dash-sidebar__brand">
        <div className="dash-sidebar__logo">O</div>
        <div>
          <div className="dash-sidebar__brand-name">Opterio</div>
          <div className="dash-sidebar__brand-sub">Training App</div>
        </div>
      </Link>

      {/* Nav */}
      <nav className="dash-sidebar__nav" aria-label="Employee navigation">
        <p className="dash-sidebar__section-label">Training</p>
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
                    layoutId="employee-active-pill"
                    className="dash-sidebar__active-indicator"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="dash-sidebar__footer">
        <div className="dash-sidebar__user">
          <div className="dash-sidebar__avatar">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="dash-sidebar__user-name">{user?.full_name || user?.email?.split('@')[0]}</div>
            <div className="dash-sidebar__user-role">Member</div>
          </div>
        </div>
        <button className="dash-sidebar__logout" onClick={handleLogout} title="Sign out">
          <LogOut size={15} strokeWidth={2} />
        </button>
      </div>
    </aside>
  )
}
