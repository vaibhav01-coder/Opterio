export default function Header({ title = 'Dashboard', isDark = false, children }) {
  return (
    <header className={`h-16 border-b px-6 flex items-center justify-between sticky top-0 z-20 ${
      isDark
        ? 'bg-ink text-white border-white/10'
        : 'bg-white text-ink border-black/10'
    }`}>
      <h1 className="font-display font-bold text-xl tracking-tight">{title}</h1>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  )
}
