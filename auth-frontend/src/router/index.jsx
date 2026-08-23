import React, { Suspense, lazy } from 'react'
import { Routes, Route, Outlet, useLocation, Link } from 'react-router-dom'
import ProtectedRoute, { PublicOnlyRoute } from '../components/ProtectedRoute'
import ErrorBoundary from '../components/ErrorBoundary'
import ScrollToTop from '../components/ScrollToTop'
import AdminLogin from '../pages/AdminLogin'
import EmployeeLogin from '../pages/EmployeeLogin'
import ForgotPassword from '../pages/ForgotPassword'
import ResetPassword from '../pages/ResetPassword'
import AuthCallback from '../pages/AuthCallback'
import Landing from '../pages/Landing'
import Pricing from '../pages/marketing/Pricing'
import Customers from '../pages/marketing/Customers'
import ProductsOverview from '../pages/marketing/ProductsOverview'
import ProductDetail from '../pages/marketing/ProductDetail'
import Solutions from '../pages/marketing/Solutions'
import Resources from '../pages/marketing/Resources'
import Company from '../pages/marketing/Company'
import Blog from '../pages/marketing/Blog'
import MarketingLayout from '../layouts/MarketingLayout'
import DashboardShell, { NestedNotFound, TopNotFound } from '../components/DashboardShell'

import {
  LayoutDashboard,
  BookOpen,
  Target,
  Shield,
  Settings,
  Bot,
  Users,
  BarChart2,
  Building2,
  RefreshCw
} from 'lucide-react'

// ── Lazy-Loaded Role Subtrees (Code-Splitting) ─────────────────────

// 1. Employee Dashboard Components
const EmployeeOverview = lazy(() => import('../pages/employee/EmployeeOverview'))
const Courses = lazy(() => import('../pages/employee/Courses'))
const CourseDetail = lazy(() => import('../pages/employee/CourseDetail'))
const Score = lazy(() => import('../pages/employee/Score'))
const Simulations = lazy(() => import('../pages/employee/Simulations'))
const EmployeeSettings = lazy(() => import('../pages/employee/Settings'))
const Assistant = lazy(() => import('../pages/employee/Assistant'))

// 2. Admin Dashboard Components
const AdminOverview = lazy(() => import('../pages/admin/AdminOverview'))
const Employees = lazy(() => import('../pages/admin/Employees'))
const AdminCourses = lazy(() => import('../pages/admin/AdminCourses'))
const AdminSimulations = lazy(() => import('../pages/admin/AdminSimulations'))
const Reports = lazy(() => import('../pages/admin/Reports'))
const AdminSettings = lazy(() => import('../pages/admin/AdminSettings'))

// 3. Super Admin Dashboard Components
const SuperAdminOverview = lazy(() => import('../pages/super-admin/SuperAdminOverview'))
const Organizations = lazy(() => import('../pages/super-admin/Organizations'))
const OrganizationDetail = lazy(() => import('../pages/super-admin/OrganizationDetail'))
const PlatformUsers = lazy(() => import('../pages/super-admin/PlatformUsers'))
const SuperAdminSettings = lazy(() => import('../pages/super-admin/SuperAdminSettings'))

// Shared Loading Shell Fallback for Suspense
function LoadingFallback({ label = 'Loading section...' }) {
  return (
    <div className="min-h-[60vh] bg-[#FBFBFB] flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3">
        <RefreshCw size={28} className="animate-spin text-ink" />
        <span className="text-sm font-bold text-ink/70">{label}</span>
      </div>
    </div>
  )
}

// Sidebar Nav Configurations
const employeeNavItems = [
  { label: 'Overview', path: '/employee', icon: LayoutDashboard },
  { label: 'My Courses', path: '/employee/courses', icon: BookOpen },
  { label: 'Simulations', path: '/employee/simulations', icon: Target },
  { label: 'My Score', path: '/employee/score', icon: Shield },
  { label: 'Sentinel AI', path: '/employee/chatbot', icon: Bot },
  { label: 'Settings', path: '/employee/settings', icon: Settings },
]

const adminNavItems = [
  { label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { label: 'Employees', path: '/admin/employees', icon: Users },
  { label: 'Courses', path: '/admin/courses', icon: BookOpen },
  { label: 'Simulations', path: '/admin/simulations', icon: Target },
  { label: 'Reports', path: '/admin/reports', icon: BarChart2 },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
]

const superAdminNavItems = [
  { label: 'Overview', path: '/super-admin', icon: LayoutDashboard },
  { label: 'Organizations', path: '/super-admin/organizations', icon: Building2 },
  { label: 'Platform Users', path: '/super-admin/platform-users', icon: Users },
  { label: 'Settings', path: '/super-admin/settings', icon: Settings },
]

// Subtree Layout Wrappers with Suspense

function EmployeeLayoutWrapper() {
  const location = useLocation()
  let title = 'Employee Portal'
  if (location.pathname === '/employee/courses') title = 'My Courses'
  else if (location.pathname.startsWith('/employee/courses/')) title = 'Course Player'
  else if (location.pathname === '/employee/simulations') title = 'Phishing Readiness'
  else if (location.pathname === '/employee/score') title = 'Security Score'
  else if (location.pathname === '/employee/chatbot' || location.pathname === '/employee/assistant') title = 'Sentinel AI Assistant'
  else if (location.pathname === '/employee/settings') title = 'Account Settings'

  return (
    <DashboardShell role="member" title={title} sidebarItems={employeeNavItems}>
      <Suspense fallback={<LoadingFallback label="Loading Employee Portal..." />}>
        <Outlet />
      </Suspense>
    </DashboardShell>
  )
}

function AdminLayoutWrapper() {
  const location = useLocation()
  let title = 'Company Admin Portal'
  if (location.pathname === '/admin/employees') title = 'Employees Management'
  else if (location.pathname === '/admin/courses') title = 'Course Authoring'
  else if (location.pathname === '/admin/simulations') title = 'Phishing Campaigns'
  else if (location.pathname === '/admin/reports') title = 'Compliance Reports'
  else if (location.pathname === '/admin/settings') title = 'Admin Settings'

  return (
    <DashboardShell role="org_admin" title={title} sidebarItems={adminNavItems}>
      <Suspense fallback={<LoadingFallback label="Loading Admin Console..." />}>
        <Outlet />
      </Suspense>
    </DashboardShell>
  )
}

function SuperAdminLayoutWrapper() {
  const location = useLocation()
  let title = 'Platform Operator Console'
  if (location.pathname.startsWith('/super-admin/organizations')) title = 'Organizations Directory'
  else if (location.pathname === '/super-admin/platform-users') title = 'Global Users'
  else if (location.pathname === '/super-admin/settings') title = 'System Settings'

  return (
    <DashboardShell role="super_admin" title={title} sidebarItems={superAdminNavItems}>
      <Suspense fallback={<LoadingFallback label="Loading Super Admin Console..." />}>
        <Outlet />
      </Suspense>
    </DashboardShell>
  )
}

function RegisterPlaceholder() {
  return (
    <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-6">
      <div className="bg-white p-8 rounded-2xl border border-black/10 text-center max-w-md space-y-4">
        <h2 className="font-bold text-xl text-ink">Book a Demo / Registration</h2>
        <p className="text-xs text-ink/60">Schedule your 1-on-1 Opterio platform demonstration.</p>
        <Link to="/app/login" className="btn-primary inline-block px-6 py-2.5 text-xs">Sign In Instead</Link>
      </div>
    </div>
  )
}


function RootLayout() {
  const location = useLocation()
  return (
    <>
      <ScrollToTop />
      <ErrorBoundary resetKey={location.pathname}>
        <Outlet />
      </ErrorBoundary>
    </>
  )
}

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        {/* Marketing Routes under Shared MarketingLayout */}
        <Route element={<MarketingLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/products" element={<ProductsOverview />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/solutions" element={<Solutions />} />
          <Route path="/solutions/:industry" element={<Solutions />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/resources/blog" element={<Blog />} />
          <Route path="/company" element={<Company />} />
          <Route path="/company/:sub" element={<Company />} />
        </Route>

        {/* Guest Only Auth Routes */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/app/login" element={<EmployeeLogin />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/auth/google/callback" element={<AuthCallback />} />
          <Route path="/register" element={<RegisterPlaceholder />} />
        </Route>

        {/* Employee Subtree (Code-Split Chunk) */}
        <Route element={<ProtectedRoute allowedRoles={['member']} />}>
          <Route path="/employee" element={<EmployeeLayoutWrapper />}>
            <Route index element={<EmployeeOverview />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/:id" element={<CourseDetail />} />
            <Route path="simulations" element={<Simulations />} />
            <Route path="score" element={<Score />} />
            <Route path="chatbot" element={<Assistant />} />
            <Route path="assistant" element={<Assistant />} />
            <Route path="settings" element={<EmployeeSettings />} />
            <Route path="*" element={<NestedNotFound />} />
          </Route>
        </Route>

        {/* Admin Subtree (Code-Split Chunk) */}
        <Route element={<ProtectedRoute allowedRoles={['org_admin', 'super_admin']} />}>
          <Route path="/admin" element={<AdminLayoutWrapper />}>
            <Route index element={<AdminOverview />} />
            <Route path="employees" element={<Employees />} />
            <Route path="courses" element={<AdminCourses />} />
            <Route path="simulations" element={<AdminSimulations />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="*" element={<NestedNotFound />} />
          </Route>
        </Route>

        {/* Super Admin Subtree (Code-Split Chunk) */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
          <Route path="/super-admin" element={<SuperAdminLayoutWrapper />}>
            <Route index element={<SuperAdminOverview />} />
            <Route path="organizations" element={<Organizations />} />
            <Route path="organizations/:id" element={<OrganizationDetail />} />
            <Route path="platform-users" element={<PlatformUsers />} />
            <Route path="settings" element={<SuperAdminSettings />} />
            <Route path="*" element={<NestedNotFound />} />
          </Route>
        </Route>

        {/* Top-level Catch-all 404 */}
        <Route path="*" element={<TopNotFound />} />
      </Route>
    </Routes>
  )
}
