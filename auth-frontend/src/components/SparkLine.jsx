import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts'

export default function SparkLine({ data = [], color = 'var(--primary)', height = 40 }) {
  if (!data || data.length < 2) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', color: 'var(--color-muted)', fontSize: '0.75rem' }}>
        No data
      </div>
    )
  }

  const normalized = data.map((v, i) => ({ i, v: typeof v === 'object' ? v.value : v }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={normalized} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.[0] ? (
              <div style={{
                background: '#111', color: '#fff', fontSize: '0.75rem',
                padding: '4px 8px', borderRadius: 4
              }}>
                {payload[0].value}
              </div>
            ) : null
          }
        />
        <Line
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={2}
          dot={false}
          isAnimationActive
          animationDuration={600}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
