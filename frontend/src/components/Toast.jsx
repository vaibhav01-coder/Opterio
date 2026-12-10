import { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

const TOAST_ICONS = {
  success: { Icon: CheckCircle2, bg: 'bg-ink text-white border-sage/40', iconColor: 'text-sage' },
  warning: { Icon: AlertTriangle, bg: 'bg-ink text-white border-warning/40', iconColor: 'text-warning' },
  error:   { Icon: AlertCircle, bg: 'bg-ink text-white border-rose/40', iconColor: 'text-rose' },
  info:    { Icon: Info, bg: 'bg-ink text-white border-coral/40', iconColor: 'text-coral' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback(({ title, message, type = 'info', duration = 4000 }) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9)
    setToasts((prev) => [...prev, { id, title, message, type }])

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, duration)
    }
    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}

      {/* Top-Right Stacking Toast Container */}
      <div
        className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const config = TOAST_ICONS[toast.type] || TOAST_ICONS.info
            const IconComponent = config.Icon

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 50, scale: 0.95 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className={`pointer-events-auto p-4 rounded-xl border shadow-lg flex items-start gap-3 ${config.bg}`}
              >
                <IconComponent size={20} className={`flex-shrink-0 mt-0.5 ${config.iconColor}`} />
                <div className="flex-1 pr-2">
                  {toast.title && <div className="font-bold text-sm text-white mb-0.5">{toast.title}</div>}
                  {toast.message && <div className="text-xs text-white/80 font-normal leading-snug">{toast.message}</div>}
                </div>
                <button
                  onClick={() => removeToast(toast.id)}
                  className="text-white/60 hover:text-white transition-colors p-1 rounded focus-visible:outline-2 focus-visible:outline-white"
                  aria-label="Close notification"
                >
                  <X size={14} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
