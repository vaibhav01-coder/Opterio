import { motion } from 'framer-motion'

const VARIANTS = {
  primary:   'bg-ink text-white hover:bg-black/90 focus-visible:outline-ink',
  secondary: 'bg-white text-ink border border-black/15 hover:bg-black/5 focus-visible:outline-ink',
  ghost:     'bg-transparent text-ink hover:bg-black/5 focus-visible:outline-ink',
  danger:    'bg-rose text-white hover:bg-rose/90 focus-visible:outline-rose',
}

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg font-bold',
  md: 'px-4 py-2 text-xs rounded-xl font-bold',
  lg: 'px-5 py-2.5 text-sm rounded-xl font-bold',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  disabled,
  className = '',
  ...props
}) {
  const variantClass = VARIANTS[variant] ?? VARIANTS.primary
  const sizeClass = SIZES[size] ?? SIZES.md

  return (
    <motion.button
      whileHover={disabled || loading ? {} : { y: -1, scale: 1.01 }}
      whileTap={disabled || loading ? {} : { scale: 0.98 }}
      className={`inline-flex items-center justify-center gap-2 transition-all ${variantClass} ${sizeClass} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" aria-label="Loading" />
      ) : Icon ? (
        <Icon size={16} strokeWidth={2} />
      ) : null}
      {children}
      {IconRight && !loading && <IconRight size={16} strokeWidth={2} />}
    </motion.button>
  )
}
