import { useState, useEffect, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Play, ShieldCheck, Lock } from 'lucide-react'

export function useCountUp(target, duration = 2000, startNow = false) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!startNow) return

    let startTimestamp = null
    const numericTarget = typeof target === 'number' ? target : parseFloat(target)

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp
      const progress = Math.min((timestamp - startTimestamp) / duration, 1)
      setCount(Math.floor(progress * numericTarget))

      if (progress < 1) {
        window.requestAnimationFrame(step)
      } else {
        setCount(numericTarget)
      }
    }

    window.requestAnimationFrame(step)
  }, [target, duration, startNow])

  return count
}

function StatCard({ number, prefix = '', suffix = '', label, source }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-50px' })
  const count = useCountUp(number, 1800, isInView)

  return (
    <div ref={ref} className="bg-white border border-black/10 rounded-xl p-6">
      <div className="font-display font-bold text-4xl text-ink tracking-tight mb-1">
        {prefix}{isInView ? count : 0}{suffix}
      </div>
      <div className="font-bold text-sm text-ink mb-1">{label}</div>
      <div className="text-xs text-ink/60 font-normal leading-normal">{source}</div>
    </div>
  )
}

export default function HeroStats() {
  const navigate = useNavigate()

  return (
    <section className="bg-white text-ink pt-12 pb-16">
      <div className="max-w-7xl mx-auto px-6">
        {/* Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-16">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-block px-3 py-1 rounded-full bg-peach/40 border border-coral/30 text-ink text-xs font-bold uppercase tracking-wider">
              Human Risk Management Platform
            </span>

            <h1 className="font-display font-bold text-4xl sm:text-6xl text-ink tracking-tight leading-[1.08]">
              Defend your enterprise against <span className="underline decoration-coral decoration-4 underline-offset-4">AI-driven threats.</span>
            </h1>

            <p className="text-base sm:text-lg text-ink/70 font-normal max-w-2xl leading-relaxed">
              Transform employees into your strongest defense layer with micro-learning, deepfake attack simulations, and real-time security scoring.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => navigate('/register')}
                className="btn-primary px-6 py-3 text-sm flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
              >
                <span>Book a Demo</span>
                <ArrowRight size={16} />
              </button>

              <button
                onClick={() => navigate('/products/security-awareness-training')}
                className="px-6 py-3 rounded-lg border border-ink text-ink font-bold text-sm hover:bg-peach/20 transition-all flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
              >
                <Play size={14} className="fill-ink" />
                <span>Take a Tour</span>
              </button>
            </div>

            <div className="flex items-center gap-6 pt-2 text-xs font-normal text-ink/60">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-sage" />
                <span>SOC 2 Type II Certified</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock size={16} className="text-coral" />
                <span>Zero Trust Compatible</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Telemetry Panel */}
          <div className="lg:col-span-5">
            <div className="bg-ink text-white rounded-2xl p-6 border border-white/10 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <div className="font-bold text-sm text-white">Opterio Sentinel AI</div>
                  <div className="text-xs font-normal text-white/60">Human Risk Telemetry</div>
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-sage/20 text-sage uppercase">
                  Active
                </span>
              </div>

              <div className="space-y-3">
                <div className="bg-white/5 rounded-lg p-3 border border-white/5 space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-white/80 font-normal">Organization Phish Resilience</span>
                    <span className="text-sage">94.2% (+12.8%)</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-sage rounded-full w-[94%]" />
                  </div>
                </div>

                <div className="bg-white/5 rounded-lg p-3 border border-white/5 space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-white/80 font-normal">AI Voice Clone Defense</span>
                    <span className="text-coral">98.5%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-coral rounded-full w-[98%]" />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-peach/10 border border-peach/20 text-xs font-normal text-peach">
                  <strong>Insight:</strong> Executive vulnerability reduced 87% after 3 micro-drills.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            number={98}
            suffix="%"
            label="Phishing Catch Rate"
            source="Based on 1.2M+ simulated drills across enterprise deployments."
          />
          <StatCard
            number={85}
            suffix="%"
            label="Reduction in Security Incidents"
            source="Customer data measured across 12-month training cycles."
          />
          <StatCard
            number={3}
            prefix="< "
            suffix=" min"
            label="Average Micro-Lesson Duration"
            source="Designed to maximize retention without disrupting workflow."
          />
        </div>
      </div>
    </section>
  )
}
