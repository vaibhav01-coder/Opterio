import { useNavigate } from 'react-router-dom'
import { FileVideo, GraduationCap, Users, Wrench, ShieldAlert, Video, FileCode, FileText, Monitor, Rss, Newspaper, ArrowRight } from 'lucide-react'

const FREE_TRAININGS = [
  { Icon: FileVideo,   color: 'bg-amber-400/10 text-amber-400',    title: 'Protect Older Adults',       desc: 'Targeted micro-learning for senior employees most vulnerable to phone scams and account takeovers.' },
  { Icon: GraduationCap, color: 'bg-blue-400/10 text-blue-400',   title: 'Protect Students',            desc: 'Campus-focused security awareness covering phishing, credential theft, and public Wi-Fi risks.' },
  { Icon: Users,       color: 'bg-purple-400/10 text-purple-400',  title: 'Featured Guest Series',       desc: 'Live expert-led security training sessions with CISOs, researchers, and threat intelligence analysts.' },
]

const FREE_TOOLS = [
  { Icon: Wrench,      color: 'bg-yellow/10 text-yellow',           title: 'Phishing Risk Test',         desc: 'Measure your team\'s phishing susceptibility in under 2 minutes. No sign-up required.' },
  { Icon: ShieldAlert, color: 'bg-red-400/10 text-red-400',         title: 'Threat Wire',                desc: 'Live feed of active phishing campaigns, lookalike domains, and credential harvesters.' },
  { Icon: Video,       color: 'bg-cyan-400/10 text-cyan-400',       title: 'Deepfake Studio',            desc: 'Interactive test to see if your employees can spot AI voice clones and synthetic media.' },
]

const MORE = [
  { Icon: FileCode,    title: 'Guides',               desc: 'In-depth security playbooks and implementation guides.' },
  { Icon: FileText,    title: 'Templates & Checklists', desc: 'Ready-to-use security awareness frameworks and audit checklists.' },
  { Icon: Monitor,     title: 'Webinars',             desc: 'Live and on-demand expert sessions on the latest threat vectors.' },
  { Icon: Rss,         title: 'Product Updates',      desc: 'Stay current on the latest Opterio feature releases and improvements.' },
  { Icon: Newspaper,   title: 'Blog',                 desc: 'Threat research, awareness insights, and CISO perspectives.' },
]

export default function Resources() {
  const navigate = useNavigate()
  return (
    <>
      <section className="bg-ink text-white py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">KNOWLEDGE CENTER</span>
          <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">Free Security Awareness Resources</h1>
          <p className="text-white/60 text-[17px] leading-relaxed">Playbooks, risk auditors, live threat feeds, and research reports — all free.</p>
        </div>
      </section>

      {/* Free Trainings */}
      <section className="py-20 bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="font-display font-bold text-ink text-[30px] mb-8">Free Trainings</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {FREE_TRAININGS.map(t => (
              <div key={t.title} className="bg-white border border-[#E5E5E0] rounded-2xl p-8 hover:-translate-y-1 hover:shadow-lg transition-all duration-200 cursor-pointer" onClick={() => navigate('/register')}>
                <div className={`w-12 h-12 rounded-xl ${t.color.split(' ')[0]} flex items-center justify-center mb-5`}>
                  <t.Icon size={22} className={t.color.split(' ')[1]} />
                </div>
                <h3 className="font-bold text-[18px] text-ink mb-3">{t.title}</h3>
                <p className="text-[14px] text-[#595959] leading-relaxed mb-5">{t.desc}</p>
                <span className="text-[13px] font-bold text-ink flex items-center gap-1">Access Free Training <ArrowRight size={13} /></span>
              </div>
            ))}
          </div>

          <h2 className="font-display font-bold text-ink text-[30px] mb-8">Free Tools</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {FREE_TOOLS.map(t => (
              <div key={t.title} className="bg-white border border-[#E5E5E0] rounded-2xl p-8 hover:-translate-y-1 hover:shadow-lg transition-all duration-200 cursor-pointer" onClick={() => navigate('/register')}>
                <div className={`w-12 h-12 rounded-xl ${t.color.split(' ')[0]} flex items-center justify-center mb-5`}>
                  <t.Icon size={22} className={t.color.split(' ')[1]} />
                </div>
                <h3 className="font-bold text-[18px] text-ink mb-3">{t.title}</h3>
                <p className="text-[14px] text-[#595959] leading-relaxed mb-5">{t.desc}</p>
                <span className="text-[13px] font-bold text-ink flex items-center gap-1">Launch Tool <ArrowRight size={13} /></span>
              </div>
            ))}
          </div>

          <h2 className="font-display font-bold text-ink text-[30px] mb-8">More Resources</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MORE.map(r => (
              <div key={r.title} className="flex items-start gap-4 bg-white border border-[#E5E5E0] rounded-xl p-5 hover:border-ink cursor-pointer transition-colors" onClick={() => navigate(r.title === 'Blog' ? '/resources/blog' : '/resources')}>
                <div className="w-10 h-10 rounded-lg bg-[#F7F7F5] flex items-center justify-center flex-shrink-0">
                  <r.Icon size={18} className="text-[#595959]" />
                </div>
                <div>
                  <div className="font-bold text-[14px] text-ink mb-0.5">{r.title}</div>
                  <div className="text-[12px] text-[#8A8A85]">{r.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-display font-bold text-[38px] mb-4">Want a Custom Risk Assessment?</h2>
          <p className="text-white/60 text-[16px] mb-8">Book a free 30-minute session with a security expert to audit your current program.</p>
          <button onClick={() => navigate('/register')} className="bg-yellow text-ink font-bold text-[16px] px-9 py-4 rounded-xl hover:bg-yellow-hover transition-colors">
            Book a Free Session <ArrowRight size={16} className="inline ml-2" />
          </button>
        </div>
      </section>
    </>
  )
}
