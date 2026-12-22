import { useId } from 'react'

export default function OpterioLogo({ size = 32, variant = 'dark' }) {
  const uid = useId()
  const bgId = `opterio-bg-${uid}`
  const cyanId = `opterio-cyan-${uid}`
  const coralId = `opterio-coral-${uid}`

  const isCoralBg = variant === 'coral'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isCoralBg ? '#182024' : '#0F172A'} />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={cyanId} x1="12" y1="12" x2="36" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id={coralId} x1="52" y1="12" x2="28" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF847C" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
      <path
        d="M32 6L54 18.5V45.5L32 58L10 45.5V18.5L32 6Z"
        stroke={isCoralBg ? '#FF847C' : '#334155'}
        strokeOpacity={isCoralBg ? 0.45 : 1}
        strokeWidth="1.5"
      />
      <path d="M30 13L15 21.5V42.5L30 51V41.5L22.5 37V27L30 22.5V13Z" fill={`url(#${cyanId})`} />
      <path d="M34 13L49 21.5V42.5L34 51V41.5L41.5 37V27L34 22.5V13Z" fill={`url(#${coralId})`} />
      <path d="M32 25.5L38.5 32L32 38.5L25.5 32L32 25.5Z" fill="#FFFFFF" />
    </svg>
  )
}
