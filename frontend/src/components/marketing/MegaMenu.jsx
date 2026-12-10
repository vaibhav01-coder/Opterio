import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

export default function MegaMenu({ label, items, promo }) {
  const [isOpen, setIsOpen] = useState(false)
  const openTimer = useRef(null)
  const closeTimer = useRef(null)
  const menuRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    return () => {
      clearTimeout(openTimer.current)
      clearTimeout(closeTimer.current)
    }
  }, [])

  // Close on outside click or escape key press
  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleMouseEnter = () => {
    clearTimeout(closeTimer.current)
    openTimer.current = setTimeout(() => setIsOpen(true), 90)
  }

  const handleMouseLeave = () => {
    clearTimeout(openTimer.current)
    closeTimer.current = setTimeout(() => setIsOpen(false), 120)
  }

  const handleFocus = () => {
    clearTimeout(closeTimer.current)
    setIsOpen(true)
  }

  const handleBlur = (e) => {
    // Only close if focus moves outside the menu container
    if (menuRef.current && !menuRef.current.contains(e.relatedTarget)) {
      clearTimeout(openTimer.current)
      closeTimer.current = setTimeout(() => setIsOpen(false), 100)
    }
  }

  const handleTapToggle = (e) => {
    e.stopPropagation()
    clearTimeout(openTimer.current)
    clearTimeout(closeTimer.current)
    setIsOpen(prev => !prev)
  }

  return (
    <div
      ref={menuRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        onClick={handleTapToggle}
        className={`flex items-center gap-1.5 px-3 py-2 text-sm font-bold transition-colors rounded-lg focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 ${
          isOpen ? 'text-ink bg-peach/40' : 'text-ink/70 hover:text-ink hover:bg-peach/20'
        }`}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span>{label}</span>
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-coral' : 'text-ink/40'}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-full mt-2 w-[500px] bg-ink text-white rounded-xl p-5 shadow-md z-50 border border-white/10"
            role="menu"
          >
            <div className="grid grid-cols-2 gap-3">
              {items.map((item, idx) => {
                const Icon = item.icon
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.12, delay: idx * 0.03 }}
                  >
                    <Link
                      to={item.href || '#'}
                      onClick={() => setIsOpen(false)}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-white/10 transition-colors group focus-visible:outline-2 focus-visible:outline-coral"
                      role="menuitem"
                    >
                      {Icon && (
                        <div className="w-8 h-8 rounded bg-coral/20 text-coral flex items-center justify-center flex-shrink-0 group-hover:bg-coral group-hover:text-ink transition-colors">
                          <Icon size={16} />
                        </div>
                      )}
                      <div>
                        <div className="text-sm font-bold text-white group-hover:text-peach transition-colors">
                          {item.title}
                        </div>
                        {item.description && (
                          <div className="text-xs text-white/60 mt-0.5 leading-tight font-normal">
                            {item.description}
                          </div>
                        )}
                      </div>
                    </Link>
                  </motion.div>
                )
              })}
            </div>

            {promo && (
              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-normal text-white/70">
                <span>{promo.text}</span>
                <Link
                  to={promo.href}
                  onClick={() => setIsOpen(false)}
                  className="text-coral font-bold hover:underline focus-visible:outline-2 focus-visible:outline-coral"
                >
                  {promo.action} &rarr;
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
