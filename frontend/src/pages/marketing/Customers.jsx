import { useNavigate } from 'react-router-dom'
import { ArrowRight, Filter } from 'lucide-react'

const CASES = [
  { company: 'FinTech Global',       industry: 'Financial Services', size: 'Enterprise',  metric: '78%',   metricLabel: 'Drop in phishing click-through rate', quote: 'Opterio allowed us to measure individual employee vulnerability scores continuously and automate targeted remedial training.', ciso: 'Sarah Jenkins, CISO' },
  { company: 'Apex Health Systems',  industry: 'Healthcare',         size: 'Enterprise',  metric: '100%',  metricLabel: 'HIPAA audit pass rate across 12,000 employees', quote: 'Automated role-based delivery saved our compliance team 40+ hours per month while increasing completion rates to 98%.', ciso: 'David Vance, VP Security' },
  { company: 'Veridian SaaS',        industry: 'Technology',         size: 'Mid-Market',  metric: '3.5×',  metricLabel: 'Faster threat escalation speed',    quote: 'Employees now actively compete to report simulated phishing attacks using the one-click reporting button.', ciso: 'Elena Rostova, CIO' },
  { company: 'Cedar Education',      industry: 'Education',          size: 'Mid-Market',  metric: '94%',   metricLabel: 'Faculty training completion rate',  quote: 'We deployed Opterio across 8 campuses in one afternoon. The SSO integration was seamless and the results were immediate.', ciso: 'Dr. Mark Lim, IT Director' },
  { company: 'Northwind Health',     industry: 'Healthcare',         size: 'Enterprise',  metric: '55%',   metricLabel: 'Reduction in credential phishing exposure', quote: 'The AI-adaptive lessons dramatically reduced the time our security team spent reminding employees about policy basics.', ciso: 'Patricia Osei, CISO' },
  { company: 'Alloy Services Group', industry: 'Professional Svcs',  size: 'SMB',         metric: '4.1×',  metricLabel: 'ROI on first phishing drill campaign', quote: 'As a 60-person firm, Opterio gave us enterprise-level protection without enterprise-level complexity or cost.', ciso: 'James Tan, Managing Partner' },
]

const INDUSTRIES = ['All', 'Financial Services', 'Healthcare', 'Technology', 'Education', 'Professional Svcs']

export default function Customers() {
  const navigate = useNavigate()
  return (
    <>
      <section className="bg-ink text-white py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">CUSTOMER STORIES</span>
          <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">Proven Security Results at Enterprise Scale</h1>
          <p className="text-white/60 text-[17px] leading-relaxed">See how CISOs and security leaders use Opterio to reduce human risk and prove compliance.</p>
        </div>
      </section>

      {/* Stats summary */}
      <div className="bg-[#F7F7F5] border-b border-[#E5E5E0]">
        <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-3 gap-8 text-center">
          {[['500+', 'Security teams worldwide'],['42%', 'Average risk score reduction'],['98%', 'Program completion rate']].map(([n, l]) => (
            <div key={l}><div className="font-display font-black text-[40px] text-ink">{n}</div><div className="text-[13px] text-[#8A8A85] font-medium mt-1">{l}</div></div>
          ))}
        </div>
      </div>

      {/* Filter pills */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-wrap items-center gap-2 mb-10">
            <Filter size={14} className="text-[#8A8A85]" />
            {INDUSTRIES.map(ind => (
              <button key={ind} className={`px-4 py-1.5 rounded-full text-[13px] font-bold border transition-colors ${ind === 'All' ? 'bg-ink text-white border-ink' : 'border-[#E5E5E0] text-[#595959] hover:border-ink hover:text-ink'}`}>
                {ind}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CASES.map(c => (
              <div key={c.company} className="bg-ink text-white rounded-2xl p-8 flex flex-col hover:-translate-y-1 transition-transform duration-200">
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-4">{c.company} · {c.industry}</div>
                <div className="font-display font-black text-[48px] text-yellow leading-none mb-1">{c.metric}</div>
                <div className="text-[13px] text-white/50 mb-6">{c.metricLabel}</div>
                <blockquote className="text-[14px] text-white/75 italic leading-relaxed flex-1">&quot;{c.quote}&quot;</blockquote>
                <div className="mt-6 pt-4 border-t border-white/10 text-[12px] font-bold text-white/40">{c.ciso}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-display font-bold text-[38px] mb-4">Join 500+ Security Teams</h2>
          <p className="text-white/60 text-[16px] mb-8">Start your 14-day free trial — no credit card, no setup complexity.</p>
          <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[16px] px-9 py-4 rounded-xl hover:bg-yellow-hover transition-colors">
            Start Free Trial <ArrowRight size={16} className="inline ml-2" />
          </button>
        </div>
      </section>

    </>
  )
}
