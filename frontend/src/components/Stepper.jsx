import { motion } from 'framer-motion'
import { Check } from 'lucide-react'

export default function Stepper({ steps = [], currentStep = 0, onStepClick, accentColor = 'coral' }) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between relative max-w-2xl mx-auto p-1.5 bg-[#F7F7F5] rounded-xl border border-black/5">
        {steps.map((step, idx) => {
          const isActive = idx === currentStep
          const isCompleted = idx < currentStep

          return (
            <button
              key={step.id || idx}
              onClick={() => onStepClick && onStepClick(idx)}
              disabled={!onStepClick}
              className={`relative flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors z-10 flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-ink ${
                isActive
                  ? 'text-white'
                  : isCompleted
                  ? 'text-ink/80 hover:text-ink'
                  : 'text-ink/40'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeStepperPill"
                  className="absolute inset-0 bg-ink rounded-lg z-0"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <span className={`relative z-10 flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                isActive
                  ? 'bg-coral text-ink'
                  : isCompleted
                  ? 'bg-sage text-white'
                  : 'bg-black/10 text-ink/60'
              }`}>
                {isCompleted ? <Check size={12} /> : idx + 1}
              </span>
              <span className="relative z-10 truncate hidden sm:inline">{step.title || step.label || `Step ${idx + 1}`}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
