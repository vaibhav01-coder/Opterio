export const ROLE_HOME_ROUTES = {
  member: '/employee',
  org_admin: '/admin',
  super_admin: '/super-admin',
}

export const ROLE_LOGIN_ROUTES = {
  member: '/app/login',
  org_admin: '/admin/login',
  super_admin: '/admin/login',
}

const SECTION_CARDS = {
  training: [
    {
      title: 'Assigned curriculum',
      body: 'Role-specific coursework, deadlines, and completion criteria will surface here.',
    },
    {
      title: 'Priorities',
      body: 'Quick filters for urgent training gaps and high-risk modules are coming next.',
    },
    {
      title: 'Learning detail',
      body: 'Module previews, due dates, and progress markers will plug into this shell.',
    },
  ],
  progress: [
    {
      title: 'Completion history',
      body: 'Completion trends and milestone history will be tracked in this section.',
    },
    {
      title: 'Assessment results',
      body: 'Quiz scores, retake guidance, and readiness indicators will appear here.',
    },
    {
      title: 'Manager visibility',
      body: 'Progress updates that matter for coaching and compliance will be summarized here.',
    },
  ],
  simulations: [
    {
      title: 'Scenario library',
      body: 'Upcoming drills and prior simulation outcomes will be grouped here.',
    },
    {
      title: 'Behavior insights',
      body: 'Click rates, reporting actions, and follow-up coaching signals will land here.',
    },
    {
      title: 'Operational cadence',
      body: 'Calendar views and delivery schedules will connect to this panel soon.',
    },
  ],
  settings: [
    {
      title: 'Profile controls',
      body: 'Notification preferences, learner settings, and security options will live here.',
    },
    {
      title: 'Access context',
      body: 'You will be able to review your current permissions and org membership in this area.',
    },
    {
      title: 'Support workflows',
      body: 'Help, contact options, and account maintenance flows will be added here.',
    },
  ],
  employees: [
    {
      title: 'Directory management',
      body: 'Employee records, statuses, and invite workflows will be managed from this view.',
    },
    {
      title: 'Access oversight',
      body: 'Role assignments, learner state, and enrollment actions will plug in here.',
    },
    {
      title: 'Team operations',
      body: 'Bulk actions and coaching workflows are planned for this section.',
    },
  ],
  'training-modules': [
    {
      title: 'Module catalog',
      body: 'Internal content, vendor modules, and assignment templates will be organized here.',
    },
    {
      title: 'Curriculum planning',
      body: 'Program sequencing and cohort targeting tools will connect to this area.',
    },
    {
      title: 'Content operations',
      body: 'Versioning, status controls, and launch readiness will surface here.',
    },
  ],
  reports: [
    {
      title: 'Executive reporting',
      body: 'Leadership-ready summaries and benchmark views will live in this reporting suite.',
    },
    {
      title: 'Risk trends',
      body: 'Program outcomes, behavioral change, and simulation performance will be visualized here.',
    },
    {
      title: 'Exports',
      body: 'Scheduled reports and compliance-friendly exports are planned for this section.',
    },
  ],
  organizations: [
    {
      title: 'Tenant oversight',
      body: 'Organization health, onboarding state, and account lifecycle controls will appear here.',
    },
    {
      title: 'Portfolio management',
      body: 'Cross-tenant trends and account segmentation will be accessible from this page.',
    },
    {
      title: 'Platform operations',
      body: 'Escalation handling, interventions, and rollout tasks will connect to this workspace.',
    },
  ],
  'platform-users': [
    {
      title: 'Identity inventory',
      body: 'Platform-level user records, access reviews, and privilege controls will land here.',
    },
    {
      title: 'Access assurance',
      body: 'Audit support and cross-tenant permission checks will be managed from this section.',
    },
    {
      title: 'Lifecycle workflows',
      body: 'Suspension, activation, and remediation actions are reserved for this view.',
    },
  ],
  'system-settings': [
    {
      title: 'Global controls',
      body: 'Platform configuration, defaults, and environment settings will be grouped here.',
    },
    {
      title: 'Operational safeguards',
      body: 'Audit hooks, security posture controls, and policy configuration will surface here.',
    },
    {
      title: 'Service status',
      body: 'Global notices, maintenance controls, and uptime-related actions will live here.',
    },
  ],
}

export const ROLE_CONFIG = {
  member: {
    appName: 'Opterio',
    workspaceClass: 'workspace--member',
    sidebarKicker: 'Training App',
    headerEyebrow: 'Training app',
    scopeLabel: 'Personal training workspace',
    sidebarNote:
      'Stay current on required learning, monitor simulation readiness, and keep your individual risk posture moving down.',
    nav: ['courses', 'simulations', 'score', 'settings'],
    overviewStats: [
      { label: 'Modules completed', value: '-', note: 'Learner progress will appear here.' },
      { label: 'Current risk score', value: '-', note: 'Calculated after behavior scoring is connected.' },
      { label: 'Upcoming simulation', value: '-', note: 'Next assigned drill will populate here.' },
    ],
    sections: {
      home: {
        title: 'Employee Workspace',
        description:
          'Your personal training surface for assigned learning, performance updates, and simulation readiness.',
        eyebrow: 'Training snapshot',
      },
      courses: {
        title: 'My Courses',
        navLabel: 'My Courses',
        description: 'Assigned coursework, modules, and lesson completions.',
        eyebrow: 'Training queue',
      },
      simulations: {
        title: 'Simulations',
        navLabel: 'Simulations',
        description: 'Recent drills, expected scenarios, and follow-up coaching moments.',
        eyebrow: 'Simulation readiness',
      },
      score: {
        title: 'My Risk Score',
        navLabel: 'My Score',
        description: 'Your behavioral risk score history and current risk level.',
        eyebrow: 'Risk scoring',
      },
      settings: {
        title: 'Settings',
        navLabel: 'Settings',
        description: 'Profile preferences and personal security configuration.',
        eyebrow: 'Account settings',
      },
    },
  },
  org_admin: {
    appName: 'Opterio',
    workspaceClass: 'workspace--admin',
    sidebarKicker: 'Admin Portal',
    headerEyebrow: 'Organization oversight',
    scopeLabel: 'Organization-wide command center',
    sidebarNote:
      'Coordinate learning programs, employee readiness, and simulation operations from a single administrative control plane.',
    nav: ['home', 'employees', 'courses', 'simulations', 'reports', 'settings'],
    overviewStats: [
      { label: 'Total employees', value: '-', note: 'Directory metrics will appear after identity sync.' },
      { label: 'Avg. risk score', value: '-', note: 'Behavioral scoring will roll up into this view.' },
      {
        label: 'Simulations sent this month',
        value: '-',
        note: 'Campaign activity will be summarized here.',
      },
    ],
    sections: {
      home: {
        title: 'Admin Dashboard',
        navLabel: 'Dashboard',
        description:
          'Monitor training operations, employee readiness, and simulation outcomes across your organization.',
        eyebrow: 'Operations overview',
      },
      employees: {
        title: 'Employees',
        navLabel: 'Employees',
        description: 'Employee risk scores, readiness, and user management.',
        eyebrow: 'People operations',
      },
      courses: {
        title: 'Courses',
        navLabel: 'Courses',
        description: 'Manage learning content, modules, and lesson assignments.',
        eyebrow: 'Curriculum management',
      },
      simulations: {
        title: 'Simulations',
        navLabel: 'Simulations',
        description: 'Campaign planning, simulation launch, and tracking.',
        eyebrow: 'Simulation operations',
      },
      reports: {
        title: 'Reports',
        navLabel: 'Reports',
        description: 'Generate and view program health and compliance reports.',
        eyebrow: 'Reporting hub',
      },
      settings: {
        title: 'Settings',
        navLabel: 'Settings',
        description: 'Administrative preferences and operational defaults.',
        eyebrow: 'Admin settings',
      },
    },
  },
  super_admin: {
    appName: 'Opterio',
    workspaceClass: 'workspace--super-admin',
    sidebarKicker: 'Platform Control',
    headerEyebrow: 'Platform oversight',
    scopeLabel: 'Platform-wide governance',
    sidebarNote:
      'Run cross-tenant operations, coordinate platform controls, and keep the entire training environment aligned.',
    nav: ['home', 'organizations', 'platform-users', 'system-settings'],
    overviewStats: [
      {
        label: 'Total organizations',
        value: '-',
        note: 'Tenant portfolio totals will be visible after data wiring.',
      },
      {
        label: 'Total platform users',
        value: '-',
        note: 'Cross-tenant user counts will be summarized here.',
      },
      {
        label: 'System health',
        value: '-',
        note: 'Global service and rollout posture will surface in this card.',
      },
    ],
    sections: {
      home: {
        title: 'Super Admin Dashboard',
        navLabel: 'Dashboard',
        description:
          'Track organization health, oversee platform access, and manage global operational controls.',
        eyebrow: 'Platform command',
      },
      organizations: {
        title: 'Organizations',
        navLabel: 'Organizations',
        description:
          'Tenant lifecycle, activation state, and portfolio visibility will be managed from this page.',
        eyebrow: 'Tenant governance',
        cards: SECTION_CARDS.organizations,
      },
      'platform-users': {
        title: 'Platform Users',
        navLabel: 'Platform Users',
        description:
          'Platform-level identity review, privilege oversight, and cross-tenant access controls will live here.',
        eyebrow: 'Identity governance',
        cards: SECTION_CARDS['platform-users'],
      },
      'system-settings': {
        title: 'System Settings',
        navLabel: 'System Settings',
        description:
          'Global security controls, environment policies, and operational defaults will be exposed here.',
        eyebrow: 'Global controls',
        cards: SECTION_CARDS['system-settings'],
      },
    },
  },
}

export function getHomeRouteForRole(role) {
  return ROLE_HOME_ROUTES[role] || '/app/login'
}

export function getLoginRouteForRole(role) {
  return ROLE_LOGIN_ROUTES[role] || '/app/login'
}

export function getRoleConfig(role) {
  return ROLE_CONFIG[role] || ROLE_CONFIG.member
}

export function getSectionKeyForPath(role, pathname) {
  const homeRoute = getHomeRouteForRole(role)
  const config = getRoleConfig(role)

  if (pathname === homeRoute || pathname === `${homeRoute}/`) {
    return 'home'
  }

  if (!pathname.startsWith(`${homeRoute}/`)) {
    return 'home'
  }

  const nextSegment = pathname.slice(homeRoute.length + 1).split('/')[0]
  return config.sections[nextSegment] ? nextSegment : 'home'
}

export function getSectionMeta(role, sectionKey) {
  const config = getRoleConfig(role)
  return config.sections[sectionKey] || config.sections.home
}

export function buildNavigation(role) {
  const config = getRoleConfig(role)
  const homeRoute = getHomeRouteForRole(role)

  return config.nav.map((sectionKey) => {
    const section = config.sections[sectionKey]
    return {
      key: sectionKey,
      label: section.navLabel || section.title,
      to: sectionKey === 'home' ? homeRoute : `${homeRoute}/${sectionKey}`,
      end: sectionKey === 'home',
    }
  })
}
