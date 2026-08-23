import { useParams, useNavigate } from 'react-router-dom'
import { CheckCircle2, ArrowRight } from 'lucide-react'

const PRODUCT_DATA = {
  'security-awareness-training': {
    title: 'Security Awareness Training',
    tagline: 'Prepare every employee for AI-powered attacks in under 3 minutes a session.',
    how: [
      { step: '01', title: 'Automated Provisioning', body: 'Connect your HRIS or Identity Provider to sync users instantly via SCIM 2.0.' },
      { step: '02', title: 'Adaptive Micro-Learning', body: 'Employees complete 3-minute interactive scenario modules tailored to their risk profile and department.' },
      { step: '03', title: 'Real-Time Scoring', body: 'Track behavioral trends, generate executive board reports, and auto-assign remedial training.' },
    ],
    features: ['Role-based content tracks', 'AI adaptive difficulty', 'Automated reminder cadences', 'SCORM 1.2/2004 export', 'Progress analytics dashboard', '98% completion rate average'],
  },
  'phishing-simulations': {
    title: 'Phishing Simulations',
    tagline: 'Realistic multi-channel attack drills with instant point-of-failure coaching.',
    how: [
      { step: '01', title: 'Choose Attack Type', body: 'Select from email phishing, SMS smishing, voice vishing, or QR quishing — or run all four in a campaign.' },
      { step: '02', title: 'Launch Campaign', body: 'Set targets, schedule, and difficulty. Opterio handles delivery from realistic look-alike domains.' },
      { step: '03', title: 'Coaching & Reporting', body: 'Employees who click get instant coaching. Admins get full click-through analytics per user and department.' },
    ],
    features: ['Email, SMS, Voice & QR templates', 'One-click reporting button', 'Auto remedial training', 'Lookalike domain delivery', 'Per-user click analytics', 'Campaign ROI dashboard'],
  },
}

const DEFAULT = {
  title: 'Opterio Platform',
  tagline: 'A complete human risk management capability engineered for enterprise security teams.',
  how: [
    { step: '01', title: 'Connect & Configure', body: 'Integrate with your existing identity provider and HRIS in under 15 minutes.' },
    { step: '02', title: 'Deploy & Train', body: 'Automatically assign role-appropriate content to every employee from day one.' },
    { step: '03', title: 'Measure & Improve', body: 'Track risk reduction over time with behavioral scoring and executive dashboards.' },
  ],
  features: ['Enterprise SSO (SAML, OIDC)', 'SCIM 2.0 user sync', 'Real-time risk scoring', 'Executive reporting', 'SOC 2 Type II certified', 'GDPR & HIPAA ready'],
}

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const data = PRODUCT_DATA[slug] || DEFAULT

  return (
    <>
      {/* Hero */}
      <section className="bg-ink text-white py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <h1 className="font-display font-extrabold text-[48px] leading-[1.05] mb-5">{data.title}</h1>
          <p className="text-white/60 text-[18px] leading-relaxed mb-8">{data.tagline}</p>
          <div className="flex flex-wrap justify-center gap-4">
            <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[15px] px-8 py-3.5 rounded-xl hover:bg-yellow-hover transition-colors">
              Book a Live Demo
            </button>
            <button onClick={() => navigate('/pricing')} className="border border-white/25 text-white font-bold text-[15px] px-8 py-3.5 rounded-xl hover:bg-white/10 transition-colors">
              View Pricing
            </button>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="font-display font-bold text-ink text-[36px] text-center mb-12">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {data.how.map(h => (
              <div key={h.step} className="bg-white border border-[#E5E5E0] rounded-2xl p-8">
                <div className="w-10 h-10 rounded-xl bg-yellow flex items-center justify-center text-ink font-black text-[14px] mb-5">{h.step}</div>
                <h3 className="font-bold text-[18px] text-ink mb-3">{h.title}</h3>
                <p className="text-[14px] text-[#595959] leading-relaxed">{h.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="font-display font-bold text-ink text-[36px] text-center mb-12">Everything Included</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.features.map(f => (
              <div key={f} className="flex items-center gap-3 bg-[#F7F7F5] border border-[#E5E5E0] rounded-xl px-5 py-4">
                <CheckCircle2 size={18} className="text-green-500 flex-shrink-0" />
                <span className="font-semibold text-[14px] text-ink">{f}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Band */}
      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-display font-bold text-[38px] mb-4">Ready to Get Started?</h2>
          <p className="text-white/60 text-[16px] mb-8">Book a personalized demo and see {data.title} in action with your own data.</p>
          <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[16px] px-9 py-4 rounded-xl hover:bg-yellow-hover transition-colors">
            Book a Demo <ArrowRight size={16} className="inline ml-2" />
          </button>
        </div>
      </section>
    </>
  )
}
