import { useNavigate } from 'react-router-dom'
import { BookOpen, Target, Mail, Cpu, CheckCircle2, BarChart3, ArrowRight } from 'lucide-react'

const PRODUCTS = [
  { slug: 'security-awareness-training', Icon: BookOpen, color: 'text-amber-400', bg: 'bg-amber-400/10',
    title: 'Security Awareness Training', desc: 'Interactive micro-learning modules that prepare employees for AI-powered social engineering attacks in under 3 minutes per session.',
    features: ['Adaptive difficulty AI engine', 'Role-based content tracks', 'Automated Slack/Email reminders'] },
  { slug: 'phishing-simulations', Icon: Target, color: 'text-red-400', bg: 'bg-red-400/10',
    title: 'Phishing Simulations', desc: 'Multi-channel attack drills across Email, SMS (smishing), Voice (vishing), and QR codes (quishing) drawn from live threat feeds.',
    features: ['Real-world attack templates', 'Point-of-failure coaching', 'One-click reporting button'] },
  { slug: 'email-security', Icon: Mail, color: 'text-blue-400', bg: 'bg-blue-400/10',
    title: 'Email Threat Defense', desc: 'AI-native inbox shield that auto-remediates zero-day phishing, ransomware, and executive impersonation before employees see them.',
    features: ['Inline warning banners', 'SOC auto-quarantine', 'MS365 & Google Workspace'] },
  { slug: 'ai-governance', Icon: Cpu, color: 'text-cyan-400', bg: 'bg-cyan-400/10',
    title: 'AI App Governance', desc: 'Monitor and educate employees on safe ChatGPT & GenAI adoption — blocking PII leaks and discovering shadow AI tools in real time.',
    features: ['Real-time PII blocking', 'Shadow AI discovery', 'Custom GenAI policy training'] },
  { slug: 'compliance', Icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-400/10',
    title: 'Compliance Frameworks', desc: 'Turnkey training and audit reporting for HIPAA, SOC 2, GDPR, ISO 27001, NIST, and every major regulatory framework.',
    features: ['Automated evidence logs', 'Custom SCORM exports', 'Executive audit reports'] },
  { slug: 'risk-scoring', Icon: BarChart3, color: 'text-violet-400', bg: 'bg-violet-400/10',
    title: 'Vulnerability Risk Scoring', desc: 'Continuous behavior-based scoring that quantifies human risk per employee, department, and location from 0 to 100.',
    features: ['0–100 individual risk matrix', 'Auto remedial assignment', 'Board-level trend charts'] },
]

export default function ProductsOverview() {
  const navigate = useNavigate()
  return (
    <>
      {/* Hero */}
      <section className="bg-ink text-white py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">PRODUCT SUITE</span>
          <h1 className="font-display font-extrabold text-[52px] leading-[1.05] tracking-tight mb-5">The Opterio Security Ecosystem</h1>
          <p className="text-white/60 text-[17px] leading-relaxed">Six core capabilities engineered for complete human risk management — from awareness training to behavioral scoring.</p>
        </div>
      </section>

      {/* Product cards */}
      <section className="py-20 bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PRODUCTS.map(p => (
            <div key={p.slug} className="bg-white border border-[#E5E5E0] rounded-2xl p-8 flex flex-col hover:-translate-y-1 hover:shadow-lg transition-all duration-200">
              <div className={`w-12 h-12 rounded-xl ${p.bg} flex items-center justify-center mb-5`}>
                <p.Icon size={22} className={p.color} />
              </div>
              <h3 className="font-bold text-[19px] text-ink mb-3">{p.title}</h3>
              <p className="text-[14px] text-[#595959] leading-relaxed mb-5 flex-1">{p.desc}</p>
              <ul className="space-y-2 mb-6 border-t border-[#E5E5E0] pt-5">
                {p.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-[13px] font-semibold text-[#595959]">
                    <CheckCircle2 size={13} className="text-green-500 flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate(`/products/${p.slug}`)}
                className="w-full flex items-center justify-center gap-2 bg-ink text-white font-bold text-[14px] py-3 rounded-xl hover:bg-ink/80 transition-colors"
              >
                Learn More <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Band */}
      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-display font-bold text-[38px] mb-4">See the Full Platform in Action</h2>
          <p className="text-white/60 text-[16px] mb-8">Take a live demo with a security expert and get a custom risk assessment for your organization.</p>
          <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[16px] px-9 py-4 rounded-xl hover:bg-yellow-hover transition-colors">
            Book a Demo <ArrowRight size={16} className="inline ml-2" />
          </button>
        </div>
      </section>
    </>
  )
}
