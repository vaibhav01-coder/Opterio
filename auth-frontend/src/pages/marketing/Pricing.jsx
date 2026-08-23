import { useEffect } from 'react'
import { Check, Shield } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const PLANS = [
  {
    name: 'Starter',
    price: '$4',
    period: 'per user / month',
    description: 'Essential awareness training for growing organizations.',
    features: ['Core Security Awareness Training', 'Standard Phishing Drills (Quarterly)', 'Email Reporting Plugin', 'Standard Analytics Dashboard', 'Email Support'],
    isPopular: false,
    cta: 'Start Free Trial',
  },
  {
    name: 'Enterprise',
    price: '$8',
    period: 'per user / month',
    description: 'Advanced AI threat defense and continuous micro-simulations.',
    features: ['All Starter Features', 'AI Phishing & Voice Deepfake Drills', 'AI Governance & Shadow AI Defense', 'Automated Compliance Reporting (SOC 2/HIPAA)', 'Custom Domain & Branding', '24/7 Dedicated Security Analyst'],
    isPopular: true,
    cta: 'Book Enterprise Demo',
  },
  {
    name: 'Custom / Federal',
    price: 'Custom',
    period: 'annual contract',
    description: 'Tailored for government, healthcare, and enterprise scaled ops.',
    features: ['Full On-Premise / Hybrid Deployment', 'Custom Content Studio', 'FedRAMP & ISO 27001 Package', 'Dedicated Technical Account Manager', 'SLA & Executive Reporting'],
    isPopular: false,
    cta: 'Contact Sales',
  },
]

export default function Pricing() {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Pricing | Opterio Human Risk Management'
  }, [])

  return (
    <div className="py-16 max-w-7xl mx-auto px-6">
      <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
        <span className="px-3 py-1 bg-peach/40 text-ink text-xs font-extrabold uppercase rounded-full border border-coral/30">
          Transparent Pricing
        </span>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-ink">
          Predictable plans for enterprise security
        </h1>
        <p className="text-base text-ink/70">
          Scale your human risk management without hidden costs or seat penalties.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
        {PLANS.map((plan, idx) => (
          <div
            key={idx}
            className={`rounded-3xl p-8 border transition-all relative flex flex-col justify-between ${
              plan.isPopular
                ? 'bg-ink text-white border-coral shadow-2xl scale-105'
                : 'bg-white text-ink border-black/10 shadow-sm hover:border-black/20'
            }`}
          >
            {plan.isPopular && (
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-coral text-ink font-extrabold text-[11px] uppercase tracking-wider">
                Most Popular
              </div>
            )}

            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-xl">{plan.name}</h3>
                <p className={`text-xs mt-1 ${plan.isPopular ? 'text-white/60' : 'text-ink/60'}`}>
                  {plan.description}
                </p>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="font-display font-black text-4xl">{plan.price}</span>
                <span className={`text-xs ${plan.isPopular ? 'text-white/60' : 'text-ink/60'}`}>
                  {plan.period}
                </span>
              </div>

              <ul className="space-y-3 pt-2">
                {plan.features.map((feat, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs font-medium">
                    <Check size={16} className={`flex-shrink-0 mt-0.5 ${plan.isPopular ? 'text-coral' : 'text-sage'}`} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => navigate('/register')}
              className={`w-full mt-8 py-3 rounded-xl font-bold text-sm transition-all ${
                plan.isPopular
                  ? 'btn-accent'
                  : 'btn-primary'
              }`}
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
