import { useRef } from 'react'
import { useInView } from 'framer-motion'
import { useCountUp } from '../hooks/useCountUp'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line } from 'recharts'

export default function StatCard({
  label,
  number,
  value,
  prefix = '',
  suffix = '',
  previousValue,
  trend,
  sparklineData,
  interactive = false,
  isDark = false,
  className = '',
  icon: Icon,
  color,
  note,
}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-40px' })

  const rawVal = number ?? value ?? 0
  const numericVal = typeof rawVal === 'number' ? rawVal : parseFloat(rawVal)
  const isNumeric = !isNaN(numericVal)

  const animatedValue = useCountUp(isNumeric ? numericVal : 0, 1600, isInView)

  // Step 2 Fix: Trend arrow ONLY renders when previousValue is EXPLICITLY passed and not null/undefined
  const hasPreviousValue = previousValue !== null && previousValue !== undefined

  let isPositive = true
  let trendText = ''

  if (hasPreviousValue) {
    const prevNumeric = typeof previousValue === 'number' ? previousValue : parseFloat(previousValue)
    const hasNumericComparison = isNumeric && !isNaN(prevNumeric)

    if (hasNumericComparison) {
      const diff = numericVal - prevNumeric
      let pct = 0
      if (prevNumeric === 0) {
        pct = numericVal > 0 ? 100 : (numericVal < 0 ? -100 : 0)
      } else {
        pct = Math.round(((numericVal - prevNumeric) / Math.abs(prevNumeric)) * 100 * 10) / 10
      }
      isPositive = diff >= 0
      trendText = `${diff >= 0 ? '+' : ''}${pct}%`
    }

    // Explicit trend object or string override if provided
    if (trend) {
      if (typeof trend === 'object') {
        if (trend.isPositive !== undefined) {
          isPositive = Boolean(trend.isPositive)
        } else if (trend.direction !== undefined) {
          isPositive = trend.direction === 'up'
        }
        if (trend.value !== undefined) {
          trendText = trend.value
        } else if (trend.text !== undefined) {
          trendText = trend.text
        }
      } else if (typeof trend === 'string') {
        if (trend === 'up') isPositive = true
        if (trend === 'down') isPositive = false
      }
    }
  }

  return (
    <div
      ref={ref}
      className={`rounded-2xl p-6 border transition-all ${
        isDark
          ? 'bg-ink text-white border-white/10'
          : 'bg-white text-ink border-black/10 shadow-xs'
      } ${
        interactive
          ? 'hover:-translate-y-0.5 hover:scale-[1.02] cursor-pointer hover:border-black/20'
          : ''
      } ${className}`}
    >
      {/* Top Row: Label (+ Icon) + Trend Chip */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={16} style={{ color: color || 'inherit' }} />}
          <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-white/60' : 'text-ink/60'}`}>
            {label}
          </span>
        </div>

        {hasPreviousValue && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
              isPositive
                ? 'bg-sage/20 text-sage'
                : 'bg-rose/20 text-rose'
            }`}
          >
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            <span>{trendText}</span>
          </span>
        )}
      </div>

      {/* Large Number / Value */}
      <div className="font-display font-bold text-3xl sm:text-4xl tracking-tight mb-2">
        {prefix}
        {isNumeric ? (isInView ? animatedValue : 0) : rawVal}
        {suffix}
      </div>

      {note && (
        <div className={`text-xs mt-1 ${isDark ? 'text-white/50' : 'text-ink/50'}`}>
          {note}
        </div>
      )}

      {/* Optional Mini Sparkline Slot */}
      {sparklineData && sparklineData.length > 0 && (
        <div className="h-8 w-full mt-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sparklineData}>
              <Line
                type="monotone"
                dataKey="val"
                stroke={isDark ? '#FF847C' : '#2A363B'}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

