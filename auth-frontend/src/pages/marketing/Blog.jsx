import { useNavigate } from 'react-router-dom'
import { Calendar, ArrowRight } from 'lucide-react'

const POSTS = [
  {
    id: 1, category: 'THREAT RESEARCH', date: 'August 8, 2026',
    title: 'How AI Generative Voice Clones Are Revolutionizing Vishing Attacks in 2026',
    snippet: 'Attackers are using 3-second audio snippets to clone executive voices with 99% accuracy. Here is how security teams can adapt.',
    readTime: '6 min read',
  },
  {
    id: 2, category: 'BEHAVIORAL SCIENCE', date: 'July 28, 2026',
    title: 'Why Traditional Annual Security Awareness Training Fails (And What Works Instead)',
    snippet: 'Infrequent annual compliance dumps cause 80% information decay within 30 days. Continuous micro-learning changes the equation.',
    readTime: '8 min read',
  },
  {
    id: 3, category: 'SECURITY BEST PRACTICES', date: 'July 19, 2026',
    title: 'The Rise of Quishing: Spotting Malicious QR Codes in Office Environments',
    snippet: 'QR code phishing bypasses email security gateways entirely. Learn how to train your workforce to inspect destination URLs.',
    readTime: '5 min read',
  },
  {
    id: 4, category: 'COMPLIANCE', date: 'July 12, 2026',
    title: 'HIPAA 2026 Cybersecurity Amendment: What Security Teams Need to Know',
    snippet: 'The updated HIPAA cybersecurity amendment introduces mandatory phishing simulation requirements for covered entities.',
    readTime: '7 min read',
  },
  {
    id: 5, category: 'PRODUCT', date: 'July 5, 2026',
    title: 'Introducing Sentinel AI v2: Real-Time Security Coaching for Every Employee',
    snippet: 'Sentinel AI now integrates directly with your email client to provide instant contextual security guidance on suspicious messages.',
    readTime: '4 min read',
  },
  {
    id: 6, category: 'THREAT RESEARCH', date: 'June 28, 2026',
    title: 'Shadow AI Risk: How Employees Are Leaking Sensitive Data to ChatGPT',
    snippet: 'Our analysis of 10,000 enterprise sessions found 34% of employees had shared confidential data with unsanctioned AI tools.',
    readTime: '9 min read',
  },
]

const CATEGORY_COLORS = {
  'THREAT RESEARCH':       'bg-red-50 text-red-600',
  'BEHAVIORAL SCIENCE':    'bg-purple-50 text-purple-600',
  'SECURITY BEST PRACTICES': 'bg-blue-50 text-blue-600',
  'COMPLIANCE':            'bg-green-50 text-green-600',
  'PRODUCT':               'bg-amber-50 text-amber-600',
}

export default function Blog() {
  const navigate = useNavigate()
  return (
    <>
      <section className="bg-ink text-white py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">OPTERIO INSIGHTS</span>
          <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">Security Awareness Research &amp; Analysis</h1>
          <p className="text-white/60 text-[17px] leading-relaxed">Expert analysis on emerging threat vectors, human risk psychology, and compliance strategies.</p>
        </div>
      </section>

      <section className="py-20 bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {POSTS.map(post => (
            <div
              key={post.id}
              className="bg-white border border-[#E5E5E0] rounded-2xl overflow-hidden hover:-translate-y-1 hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col"
              onClick={() => navigate('/resources')}
            >
              {/* Dark header band */}
              <div className="bg-ink h-28 flex items-center justify-center px-6">
                <span className="font-display font-black text-[14px] text-yellow text-center">OPTERIO SECURITY INSIGHTS</span>
              </div>

              <div className="p-6 flex flex-col flex-1">
                <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full self-start mb-3 ${CATEGORY_COLORS[post.category] || 'bg-gray-50 text-gray-600'}`}>
                  {post.category}
                </span>
                <h3 className="font-bold text-[16px] text-ink leading-snug mb-3 flex-1">{post.title}</h3>
                <p className="text-[13px] text-[#595959] leading-relaxed mb-5">{post.snippet}</p>
                <div className="flex items-center justify-between pt-4 border-t border-[#E5E5E0] text-[12px] text-[#8A8A85]">
                  <div className="flex items-center gap-1.5"><Calendar size={12} />{post.date}</div>
                  <div className="flex items-center gap-1 font-bold text-ink">{post.readTime} <ArrowRight size={11} /></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-display font-bold text-[38px] mb-4">Stay Ahead of Threats</h2>
          <p className="text-white/60 text-[16px] mb-8">Get the weekly Opterio Security Digest — threat intel, awareness tips, and product updates.</p>
          <div className="flex gap-3 max-w-md mx-auto">
            <input type="email" placeholder="name@company.com" className="flex-1 bg-white/10 border border-white/20 text-white placeholder-white/30 px-4 py-3 rounded-xl text-[14px] focus:outline-none focus:border-yellow" />
            <button className="bg-yellow text-ink font-bold text-[14px] px-6 py-3 rounded-xl hover:bg-yellow-hover transition-colors whitespace-nowrap">Subscribe</button>
          </div>
        </div>
      </section>
    </>
  )
}
