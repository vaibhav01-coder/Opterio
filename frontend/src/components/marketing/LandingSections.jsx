import { useState } from 'react'
import { Tab } from '@headlessui/react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen, Target, Mail, Cpu, ArrowRight,
  CheckCircle2, Star
} from 'lucide-react'

const LOGOS = [
  'AcroCorp', 'CyberDefense', 'NexusTech', 'FinSecure',
  'HealthVault', 'OmniCloud', 'BioVanguard', 'ApexLogistics'
]

const FEATURES = [
  {
    id: 'training',
    label: 'Security Training',
    icon: BookOpen,
    title: 'Interactive Micro-Learning Modules',
    description: 'Engage employees with 3-minute scenario-based modules covering phishing, password hygiene, and credential defense.',
    bullets: ['Gamified scoring & badges', 'Adaptive difficulty levels', 'Automated compliance tracking'],
    tag: 'MODULE BUILDER',
  },
  {
    id: 'phishing',
    label: 'Phishing Simulations',
    icon: Target,
    title: 'Multi-Channel AI Phishing Drills',
    description: 'Simulate realistic email, SMS, and QR code attacks generated with GPT-4 to benchmark human resilience.',
    bullets: ['Instant red flags analysis', '1-click employee reporting plugin', 'Dynamic risk score adjustment'],
    tag: 'SIMULATION ENGINE',
  },
  {
    id: 'email',
    label: 'Email Security',
    icon: Mail,
    title: 'AI-Native Inbox Protection',
    description: 'Intercept phishing attempts before they hit the user inbox with neural network email inspection.',
    bullets: ['Zero-day link sandboxing', 'Vendor impersonation defense', 'Real-time alert banners'],
    tag: 'INBOX DEFENSE',
  },
  {
    id: 'ai-gov',
    label: 'AI Governance',
    icon: Cpu,
    title: 'Shadow AI & Data Leak Prevention',
    description: 'Monitor unauthorized LLM usage and prevent sensitive IP from being uploaded into public AI tools.',
    bullets: ['Real-time browser extension warnings', 'PII & secret scanner', 'Custom AI policy enforcer'],
    tag: 'GOVERNANCE LAYER',
  },
]

const CASE_STUDIES = [
  {
    quote: 'Opterio reduced our phishing click rate from 24% to under 2% in less than 90 days across 4,500 employees.',
    author: 'Elena Rostova',
    role: 'CISO, FinTech Global',
    metric: '92% Reduction in Phish Clicks',
  },
  {
    quote: 'The AI deepfake voice simulations prepared our executive team for vishing attacks that targeted our treasury.',
    author: 'Marcus Vance',
    role: 'VP Security, HealthVault',
    metric: '100% Exec Training Completion',
  },
  {
    quote: 'Automated reporting and SOC 2 evidence collection saved our compliance team 150+ hours during audit season.',
    author: 'Sarah Jenkins',
    role: 'Head of Compliance, NexusTech',
    metric: '150+ Audit Hours Saved',
  },
]

export default function LandingSections() {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const navigate = useNavigate()

  return (
    <div className="space-y-20 bg-white text-ink py-8">
      {/* 1. Logo Marquee */}
      <section className="overflow-hidden py-6 bg-[#FDFDFD] border-y border-black/5">
        <div className="max-w-7xl mx-auto px-6 mb-3 text-center text-xs font-bold uppercase tracking-widest text-ink/40">
          Trusted by Security Teams Worldwide
        </div>
        <div className="relative w-full overflow-hidden">
          <div className="flex w-[200%] animate-marquee">
            {[...LOGOS, ...LOGOS].map((logo, idx) => (
              <div
                key={idx}
                className="w-1/8 flex items-center justify-center font-display font-bold text-xl text-ink/30 tracking-tight hover:text-ink/70 transition-colors cursor-pointer select-none px-6"
              >
                {logo}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Feature Pill-Tabs Section */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-ink tracking-tight mb-3">
            Complete Human Defense Platform
          </h2>
          <p className="text-base text-ink/70 font-normal">
            Everything your organization needs to train, test, and measure employee security resilience.
          </p>
        </div>

        <Tab.Group selectedIndex={selectedIndex} onChange={setSelectedIndex}>
          {/* Tabs Navigation */}
          <Tab.List className="flex flex-wrap justify-center gap-2 p-1.5 bg-[#F7F7F5] rounded-xl max-w-3xl mx-auto mb-8 border border-black/5">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon
              const isSelected = selectedIndex === idx
              return (
                <Tab
                  key={feat.id}
                  className="relative px-4 py-2.5 rounded-lg font-bold text-xs sm:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 flex items-center gap-2 z-10 select-none"
                >
                  {isSelected && (
                    <motion.div
                      layoutId="activeTabPill"
                      className="absolute inset-0 bg-ink rounded-lg z-0"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className={`relative z-10 flex items-center gap-2 ${isSelected ? 'text-white' : 'text-ink/70 hover:text-ink'}`}>
                    <Icon size={16} className={isSelected ? 'text-coral' : ''} />
                    {feat.label}
                  </span>
                </Tab>
              )
            })}
          </Tab.List>

          {/* Preview Panel */}
          <Tab.Panels>
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="bg-[#FBFBF9] border border-black/10 rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center"
              >
                {/* Left */}
                <div className="space-y-5">
                  <span className="inline-block px-3 py-1 rounded bg-peach/40 text-ink text-[10px] font-bold tracking-wider uppercase border border-coral/30">
                    {FEATURES[selectedIndex].tag}
                  </span>

                  <h3 className="font-display font-bold text-2xl sm:text-3xl text-ink">
                    {FEATURES[selectedIndex].title}
                  </h3>

                  <p className="text-base font-normal text-ink/75 leading-relaxed">
                    {FEATURES[selectedIndex].description}
                  </p>

                  <ul className="space-y-2.5">
                    {FEATURES[selectedIndex].bullets.map((bullet, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm font-bold text-ink">
                        <CheckCircle2 size={16} className="text-sage flex-shrink-0" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => navigate('/products/security-awareness-training')}
                    className="btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
                  >
                    <span>Learn More</span>
                    <ArrowRight size={14} />
                  </button>
                </div>

                {/* Right */}
                <div className="bg-ink text-white rounded-xl p-6 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between text-xs font-normal text-white/60 border-b border-white/10 pb-2.5">
                    <span>Feature Telemetry View</span>
                    <span className="text-peach font-bold">LIVE PREVIEW</span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">{FEATURES[selectedIndex].label} Active Test</div>
                        <div className="text-[11px] font-normal text-white/50">Target Group: Enterprise Global</div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-sage/20 text-sage font-bold">PASSING</span>
                    </div>
                    <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-xs font-normal text-white/80 mb-1.5">Simulated Engagement</div>
                      <div className="w-full bg-white/10 rounded-full h-1.5">
                        <div className="bg-coral h-1.5 rounded-full w-4/5" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </Tab.Panels>
        </Tab.Group>
      </section>

      {/* 3. Customer Case Studies */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-ink tracking-tight mb-3">
            Trusted by CISOs &amp; Security Leaders
          </h2>
          <p className="text-base font-normal text-ink/70">See how enterprises transform their security culture with Opterio.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CASE_STUDIES.map((cs, idx) => (
            <div
              key={idx}
              className="bg-ink text-white rounded-2xl p-6 border border-white/10 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex text-coral gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className="fill-coral" />
                  ))}
                </div>
                <p className="text-sm font-normal text-white/90 leading-relaxed italic">
                  "{cs.quote}"
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-white/10 space-y-2">
                <div className="text-xs font-bold text-peach uppercase tracking-wider">
                  {cs.metric}
                </div>
                <div>
                  <div className="font-bold text-sm text-white">{cs.author}</div>
                  <div className="text-xs font-normal text-white/60">{cs.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Closing CTA Band */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="bg-ink text-white rounded-2xl p-10 sm:p-12 border border-white/10 text-center relative overflow-hidden">
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <span className="inline-block px-3 py-1 rounded bg-white/10 text-coral font-bold text-xs uppercase tracking-wider">
              Get Started Today
            </span>

            <h2 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight leading-tight">
              Ready to eliminate human security risks?
            </h2>

            <p className="text-base font-normal text-white/70">
              Schedule a personalized demo with our threat experts and see Opterio in action.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={() => navigate('/register')}
                className="btn-accent px-6 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-coral"
              >
                Book a Demo
              </button>
              <button
                onClick={() => navigate('/app/login')}
                className="px-6 py-3 rounded-lg bg-white/10 text-white font-bold text-sm hover:bg-white/20 transition-all border border-white/15 focus-visible:outline-2 focus-visible:outline-white"
              >
                Sign In to Portal
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
