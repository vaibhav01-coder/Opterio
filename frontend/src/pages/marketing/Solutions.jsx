import { useNavigate, useParams } from 'react-router-dom'
import { HeartPulse, Laptop, Landmark, Building2, GraduationCap, Hotel, Trophy, Users, Briefcase, Star, CheckCircle2, ArrowRight } from 'lucide-react'

const BY_INDUSTRY = [
  { slug: 'healthcare',  Icon: HeartPulse, color: 'text-red-400',    title: 'Healthcare & HIPAA',    desc: 'Protect ePHI, satisfy HIPAA, and automate mandatory workforce training across every care setting.',  benefits: ['HIPAA compliance tracking', 'Role-aware clinical training', 'Annual policy attestation'] },
  { slug: 'technology',  Icon: Laptop,     color: 'text-blue-400',   title: 'Technology & SaaS',     desc: 'Secure developer credentials, API keys, and cloud pipelines against social engineering at the speed of innovation.', benefits: ['DevOps security tracks', 'GitHub & Jira integrations', 'Quarterly drill campaigns'] },
  { slug: 'finance',     Icon: Landmark,   color: 'text-green-400',  title: 'Financial Services',    desc: 'Defend against CEO wire fraud and credential theft; satisfy SEC, FINRA, and PCI-DSS cyber governance standards.', benefits: ['SEC & FINRA compliance', 'Wire fraud drill templates', 'Board-ready risk reports'] },
  { slug: 'government',  Icon: Building2,  color: 'text-purple-400', title: 'Government & Public Sector', desc: 'Prepare agency personnel against nation-state phishing and meet FedRAMP cyber awareness benchmarks.', benefits: ['FedRAMP-aligned training', 'Classified-safe delivery', 'Annual FISMA reporting'] },
  { slug: 'services',    Icon: Briefcase,  color: 'text-amber-400',  title: 'Professional Services', desc: 'Build client trust and prove security posture during enterprise RFP reviews with auditable compliance records.', benefits: ['SOC 2 evidence packs', 'Client-facing reports', 'Custom branding'] },
  { slug: 'education',   Icon: GraduationCap, color: 'text-yellow',  title: 'Higher Education',      desc: 'Protect campus Wi-Fi networks, faculty research IP, and student credentials from targeted attacks.', benefits: ['Student & faculty tracks', 'Campus network security', 'FERPA-aligned content'] },
  { slug: 'hospitality', Icon: Hotel,      color: 'text-pink-400',   title: 'Hospitality',           desc: 'Defend every guest experience by securing front-desk staff, POS systems, and loyalty program data.', benefits: ['PCI-DSS training', 'Front-desk role tracks', 'Guest data protection'] },
  { slug: 'sports',      Icon: Trophy,     color: 'text-orange-400', title: 'Sports & Entertainment',desc: 'Protect digital assets, IP, venue networks, and athlete data from targeted cyber threats.', benefits: ['IP protection training', 'Venue network security', 'Executive protection'] },
  { slug: 'enterprise',  Icon: Building2,  color: 'text-ink',        title: 'Enterprise',            desc: 'Security at scale across every region, language, and business unit with centralized admin and reporting.', benefits: ['Multi-org management', 'Global localization', 'Dedicated TAM'] },
  { slug: 'mid-market',  Icon: Users,      color: 'text-ink',        title: 'Mid-Market',            desc: 'Right-sized awareness programs for 100–1,000 employee organizations without enterprise complexity.', benefits: ['Quick 15-min setup', 'SSO & SCIM sync', 'Per-user pricing'] },
  { slug: 'smb',         Icon: Star,       color: 'text-ink',        title: 'SMBs',                  desc: 'Affordable, automated protection for growing teams of 10–100 employees with minimal IT overhead.', benefits: ['Flat per-seat pricing', 'Self-serve setup', 'Phishing drills included'] },
]

export default function Solutions() {
  const { industry } = useParams()
  const navigate = useNavigate()
  const current = BY_INDUSTRY.find(i => i.slug === industry)

  if (current) {
    return (
      <>
        <section className="bg-ink text-white py-24">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">{current.title}</span>
              <h1 className="font-display font-extrabold text-[48px] leading-[1.05] mb-5">{current.desc}</h1>
              <ul className="space-y-3 mb-8">
                {current.benefits.map(b => (
                  <li key={b} className="flex items-center gap-2.5 text-[15px] font-semibold text-white/80">
                    <CheckCircle2 size={15} className="text-yellow flex-shrink-0" /> {b}
                  </li>
                ))}
              </ul>
              <div className="flex gap-4">
                <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[15px] px-7 py-3.5 rounded-xl hover:bg-yellow-hover transition-colors">
                  Book a Demo <ArrowRight size={15} className="inline ml-1.5" />
                </button>
                <button onClick={() => navigate('/resources')} className="border border-white/25 text-white font-bold text-[15px] px-7 py-3.5 rounded-xl hover:bg-white/10 transition-colors">
                  Get Playbook
                </button>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="bg-[#111] border border-white/10 rounded-2xl p-8 flex flex-col items-center gap-4">
                <current.Icon size={48} className={`${current.color}`} />
                <div className="text-white/40 text-center text-[14px]">Industry-specific content library and compliance framework for {current.title}</div>
              </div>
            </div>
          </div>
        </section>
        <section className="bg-navy text-white py-20 text-center">
          <div className="max-w-2xl mx-auto px-6">
            <h2 className="font-display font-bold text-[36px] mb-4">Start Protecting Your {current.title} Organization</h2>
            <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[16px] px-9 py-4 rounded-xl hover:bg-yellow-hover transition-colors">
              Start Free Trial
            </button>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <section className="bg-ink text-white py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">INDUSTRY SOLUTIONS</span>
          <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">Tailored for Your Regulatory Landscape</h1>
          <p className="text-white/60 text-[17px] leading-relaxed">From HIPAA and SOC 2 to FedRAMP — Opterio delivers turn-key awareness programs for every industry.</p>
        </div>
      </section>
      <section className="py-20 bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="font-display font-bold text-ink text-[30px] mb-8">By Industry</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
            {BY_INDUSTRY.slice(0, 8).map(ind => (
              <div
                key={ind.slug}
                onClick={() => navigate(`/solutions/${ind.slug}`)}
                className="bg-white border border-[#E5E5E0] rounded-2xl p-6 cursor-pointer hover:bg-ink hover:border-ink group transition-all duration-200"
              >
                <ind.Icon size={24} className={`${ind.color} mb-3 group-hover:text-yellow transition-colors`} />
                <h3 className="font-bold text-[15px] text-ink group-hover:text-white mb-1 transition-colors">{ind.title}</h3>
                <p className="text-[12px] text-[#8A8A85] group-hover:text-white/50 line-clamp-2 transition-colors">{ind.desc}</p>
              </div>
            ))}
          </div>
          <h2 className="font-display font-bold text-ink text-[30px] mb-8">By Company Size</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BY_INDUSTRY.slice(8).map(ind => (
              <div
                key={ind.slug}
                onClick={() => navigate(`/solutions/${ind.slug}`)}
                className="bg-white border border-[#E5E5E0] rounded-2xl p-6 cursor-pointer hover:bg-ink hover:border-ink group transition-all duration-200"
              >
                <ind.Icon size={24} className="text-ink mb-3 group-hover:text-yellow transition-colors" />
                <h3 className="font-bold text-[15px] text-ink group-hover:text-white mb-1 transition-colors">{ind.title}</h3>
                <p className="text-[12px] text-[#8A8A85] group-hover:text-white/50 line-clamp-2 transition-colors">{ind.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-display font-bold text-[38px] mb-4">Find Your Solution</h2>
          <p className="text-white/60 text-[16px] mb-8">Talk to a security expert about your industry-specific needs.</p>
          <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[16px] px-9 py-4 rounded-xl hover:bg-yellow-hover transition-colors">
            Book a Demo <ArrowRight size={16} className="inline ml-2" />
          </button>
        </div>
      </section>
    </>
  )
}
