const ROLE_LABELS = {
  member: 'Member',
  org_admin: 'Org Admin',
  super_admin: 'Super Admin',
}

const ROLE_CLASSES = {
  member: 'role-badge role-badge--member',
  org_admin: 'role-badge role-badge--org-admin',
  super_admin: 'role-badge role-badge--super-admin',
}

export default function RoleBadge({ role }) {
  const normalizedRole = role || 'member'
  const label = ROLE_LABELS[normalizedRole] || normalizedRole
  const badgeClass = ROLE_CLASSES[normalizedRole] ?? ROLE_CLASSES.member

  return (
    <span className={badgeClass}>
      {label}
    </span>
  )
}
