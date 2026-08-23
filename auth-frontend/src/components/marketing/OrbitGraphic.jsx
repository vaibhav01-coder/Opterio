import { motion } from 'framer-motion'

export default function OrbitGraphic({ size = 600 }) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="opacity-30"
      >
        <defs>
          <radialGradient id="orb-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#F5C518" stopOpacity="0.6" />
            <stop offset="60%"  stopColor="#33C7D9" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#0B1E33" stopOpacity="0"   />
          </radialGradient>
        </defs>

        {/* Core glow */}
        <circle cx={size / 2} cy={size / 2} r={size * 0.15} fill="url(#orb-grad)" />

        {/* Orbit rings */}
        {[0.25, 0.36, 0.47].map((r, i) => (
          <motion.circle
            key={i}
            cx={size / 2} cy={size / 2}
            r={size * r}
            fill="none"
            stroke={i === 0 ? '#F5C518' : i === 1 ? '#33C7D9' : '#F5C518'}
            strokeWidth={1}
            strokeDasharray={i % 2 === 0 ? '6 10' : '2 12'}
            strokeOpacity={0.35}
            animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
            transition={{ duration: 20 + i * 8, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: `${size / 2}px ${size / 2}px` }}
          />
        ))}

        {/* Satellite nodes */}
        {[
          { angle: 40,  orbit: 0.25, color: '#F5C518' },
          { angle: 140, orbit: 0.36, color: '#33C7D9' },
          { angle: 230, orbit: 0.25, color: '#33C7D9' },
          { angle: 310, orbit: 0.47, color: '#F5C518' },
        ].map(({ angle, orbit, color }, i) => {
          const rad = (angle * Math.PI) / 180
          const cx = size / 2 + Math.cos(rad) * (size * orbit)
          const cy = size / 2 + Math.sin(rad) * (size * orbit)
          return (
            <motion.circle
              key={i}
              cx={cx} cy={cy} r={5}
              fill={color}
              opacity={0.8}
              animate={{ opacity: [0.8, 0.4, 0.8] }}
              transition={{ duration: 3 + i, repeat: Infinity, ease: 'easeInOut' }}
            />
          )
        })}
      </svg>
    </div>
  )
}
