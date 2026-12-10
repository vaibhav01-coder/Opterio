import { ShieldCheck, ShieldAlert, AlertTriangle, ShieldX } from 'lucide-react'

/**
 * ACCESSIBILITY RULE ENFORCED:
 * Color is NEVER the only signal. Every RiskBadge pairs a semantic color with an explicit 
 * text label ("Low Risk", "Medium Risk", "High Risk", "Critical Risk") and an icon/dot indicator.
 */

const RISK_CONFIGS = {
  low: {
    label: 'Low Risk',
    bg: 'bg-sage/15 text-sage',
    dotBg: 'bg-sage',
    Icon: ShieldCheck,
    shouldPulse: false,
  },
  medium: {
    label: 'Medium Risk',
    bg: 'bg-coral/15 text-coral',
    dotBg: 'bg-coral',
    Icon: ShieldAlert,
    shouldPulse: false,
  },
  high: {
    label: 'High Risk',
    bg: 'bg-amber-500/15 text-amber-600',
    dotBg: 'bg-amber-500',
    Icon: AlertTriangle,
    shouldPulse: true,
  },
  critical: {
    label: 'Critical Risk',
    bg: 'bg-rose/15 text-rose',
    dotBg: 'bg-rose',
    Icon: ShieldX,
    shouldPulse: true,
  },
}

export default function RiskBadge({ level = 'low', className = '' }) {
  const config = RISK_CONFIGS[level] || RISK_CONFIGS.low
  const IconComponent = config.Icon

  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${config.bg} ${className}`}
      role="status"
    >
      <span className="relative flex h-2 w-2 items-center justify-center">
        {config.shouldPulse && (
          <span className={`absolute inline-flex h-full w-full rounded-full ${config.dotBg} opacity-75 animate-ping`} />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${config.dotBg}`} />
      </span>
      <IconComponent size={14} className="flex-shrink-0" />
      <span>{config.label}</span>
    </span>
  )
}
