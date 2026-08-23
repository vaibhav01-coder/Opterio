import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { motion } from 'framer-motion'

const RISK_COLORS = {
  low:      { stroke: '#10B981', bg: '#D1FAE5', label: 'Low Risk' },
  medium:   { stroke: '#F59E0B', bg: '#FEF3C7', label: 'Medium Risk' },
  high:     { stroke: '#EF4444', bg: '#FEE2E2', label: 'High Risk' },
  critical: { stroke: '#7C3AED', bg: '#EDE9FE', label: 'Critical' },
}

export default function RiskDonut({ score = 0, level = 'low', size = 160 }) {
  const clampedScore = Math.min(100, Math.max(0, score))
  const colors = RISK_COLORS[level] || RISK_COLORS.low
  const data = [
    { value: clampedScore },
    { value: 100 - clampedScore },
  ]

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={size * 0.35}
            outerRadius={size * 0.47}
            startAngle={90}
            endAngle={-270}
            dataKey="value"
            strokeWidth={0}
            isAnimationActive
            animationBegin={0}
            animationDuration={800}
          >
            <Cell fill={colors.stroke} />
            <Cell fill="var(--color-border)" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          style={{
            fontSize: size * 0.18,
            fontWeight: 800,
            fontFamily: 'var(--font-display)',
            color: colors.stroke,
            lineHeight: 1,
          }}
        >
          {Math.round(clampedScore)}
        </motion.span>
        <span style={{ fontSize: size * 0.08, color: 'var(--color-muted)', marginTop: 4 }}>
          {colors.label}
        </span>
      </div>
    </div>
  )
}
