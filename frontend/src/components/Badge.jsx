/**
 * ACCESSIBILITY MANDATE — RISK & STATUS BADGE RULE:
 * 
 * Color MUST NEVER be the only visual signal for conveying risk or status.
 * Any badge or status indicator created in Opterio MUST pair its color with:
 * 1. An explicit text label (e.g. "Low Risk", "Passing", "Failed").
 * 2. An accompanying icon or distinct shape whenever space allows.
 * 
 * Never render color-only status indicators (e.g., bare colored dots without text/icons).
 */

import { CheckCircle2, AlertTriangle, AlertCircle, Info, Shield } from 'lucide-react'

const BADGE_COLORS = {
  success: { bg: '#D1FAE5', color: '#065F46', dot: '#10B981', Icon: CheckCircle2 },
  warning: { bg: '#FEF3C7', color: '#92400E', dot: '#F59E0B', Icon: AlertTriangle },
  danger:  { bg: '#FEE2E2', color: '#991B1B', dot: '#EF4444', Icon: AlertCircle },
  info:    { bg: '#EFF6FF', color: '#1E40AF', dot: '#2563EB', Icon: Info },
  neutral: { bg: '#F3F4F6', color: '#374151', dot: '#9CA3AF', Icon: Shield },
  purple:  { bg: '#EDE9FE', color: '#4C1D95', dot: '#7C3AED', Icon: Shield },
}

export default function Badge({ children, variant = 'neutral', showIcon = true, className = '' }) {
  const badgeStyle = BADGE_COLORS[variant] || BADGE_COLORS.neutral
  const IconComponent = badgeStyle.Icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${className}`}
      style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.color }}
    >
      {showIcon && <IconComponent size={14} className="flex-shrink-0" />}
      <span>{children}</span>
    </span>
  )
}
