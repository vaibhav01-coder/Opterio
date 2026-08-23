import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Users, Shield, Lock, Building, Phone, Mail, MapPin, CheckCircle2, ArrowRight } from 'lucide-react'

const JOBS = [
  { title: 'Senior Full-Stack Security Engineer', dept: 'Engineering', location: 'Remote (US/EU)', type: 'Full-time' },
  { title: 'Staff Threat Intelligence Analyst', dept: 'Research', location: 'Remote', type: 'Full-time' },
  { title: 'Enterprise Account Executive', dept: 'Sales', location: 'New York / Hybrid', type: 'Full-time' },
  { title: 'Product Designer (Design Systems)', dept: 'Design', location: 'Remote', type: 'Full-time' },
]

export default function Company() {
  const { sub } = useParams()
  const navigate = useNavigate()
  const [formSent, setFormSent] = useState(false)

  // ── Sub-page rendering ──────────────────────────────────────────
  if (sub === 'careers') {
    return (
      <>
        <section className="bg-ink text-white py-24 text-center">
          <div className="max-w-3xl mx-auto px-6">
            <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">CAREERS AT OPTERIO</span>
            <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">Help Us Build the Human Firewall</h1>
            <p className="text-white/60 text-[17px]">We are on a mission to turn employees into an active security layer. Join a remote-first team of security researchers, engineers, and designers.</p>
          </div>
        </section>
        <section className="py-20 bg-[#F7F7F5]">
          <div className="max-w-4xl mx-auto px-6">
            <h2 className="font-display font-bold text-ink text-[30px] mb-8">Open Positions</h2>
            <div className="space-y-4">
              {JOBS.map((j, i) => (
                <div key={i} className="bg-white border border-[#E5E5E0] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-ink transition-colors">
                  <div>
                    <h3 className="font-bold text-[17px] text-ink">{j.title}</h3>
                    <div className="text-[13px] text-[#8A8A85] mt-1">{j.dept} · {j.location} · {j.type}</div>
                  </div>
                  <button onClick={() => alert(`Application for ${j.title} received!`)} className="bg-ink text-white font-bold text-[13px] px-5 py-2.5 rounded-xl hover:bg-ink/80 transition-colors whitespace-nowrap self-start sm:self-auto">
                    Apply Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </>
    )
  }

  if (sub === 'contact') {
    return (
      <>
        <section className="bg-ink text-white py-24 text-center">
          <div className="max-w-3xl mx-auto px-6">
            <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">CONTACT US</span>
            <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">Get in Touch with Security Experts</h1>
            <p className="text-white/60 text-[17px]">Have questions about deployment, custom enterprise plans, or media inquiries?</p>
          </div>
        </section>
        <section className="py-20 bg-[#F7F7F5]">
          <div className="max-w-5xl mx-auto px-6 grid md:grid-cols-12 gap-12">
            <div className="md:col-span-5 space-y-6">
              <h2 className="font-display font-bold text-ink text-[28px]">Contact Info</h2>
              <div className="flex items-start gap-4 text-[#595959]">
                <Mail size={20} className="text-yellow flex-shrink-0 mt-1" />
                <div><div className="font-bold text-ink text-[15px]">Email</div><div className="text-[14px]">contact@opterio.com</div></div>
              </div>
              <div className="flex items-start gap-4 text-[#595959]">
                <Phone size={20} className="text-yellow flex-shrink-0 mt-1" />
                <div><div className="font-bold text-ink text-[15px]">Phone</div><div className="text-[14px]">+1 (800) 555-OPTERIO</div></div>
              </div>
              <div className="flex items-start gap-4 text-[#595959]">
                <MapPin size={20} className="text-yellow flex-shrink-0 mt-1" />
                <div><div className="font-bold text-ink text-[15px]">Headquarters</div><div className="text-[14px]">100 Montgomery St, Suite 2200<br />San Francisco, CA 94104</div></div>
              </div>
            </div>
            <div className="md:col-span-7 bg-white border border-[#E5E5E0] rounded-2xl p-8">
              {formSent ? (
                <div className="text-center py-12">
                  <CheckCircle2 size={48} className="text-green-500 mx-auto mb-4" />
                  <h3 className="font-display font-bold text-ink text-[24px] mb-2">Message Received</h3>
                  <p className="text-[#595959] text-[14px]">Our security team will respond within 2 business hours.</p>
                </div>
              ) : (
                <form onSubmit={e => { e.preventDefault(); setFormSent(true) }} className="space-y-4">
                  <div>
                    <label className="block text-[13px] font-bold text-ink mb-1">Full Name</label>
                    <input required type="text" placeholder="Sarah Jenkins" className="w-full bg-[#F7F7F5] border border-[#E5E5E0] rounded-xl px-4 py-3 text-[14px] text-ink focus:outline-none focus:border-ink" />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-ink mb-1">Work Email</label>
                    <input required type="email" placeholder="name@company.com" className="w-full bg-[#F7F7F5] border border-[#E5E5E0] rounded-xl px-4 py-3 text-[14px] text-ink focus:outline-none focus:border-ink" />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-ink mb-1">Message</label>
                    <textarea required rows={4} placeholder="How can we help your team?" className="w-full bg-[#F7F7F5] border border-[#E5E5E0] rounded-xl px-4 py-3 text-[14px] text-ink focus:outline-none focus:border-ink" />
                  </div>
                  <button type="submit" className="w-full bg-ink text-white font-bold text-[15px] py-3.5 rounded-xl hover:bg-ink/80 transition-colors">
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </>
    )
  }

  if (sub === 'trust-center') {
    return (
      <>
        <section className="bg-ink text-white py-24 text-center">
          <div className="max-w-3xl mx-auto px-6">
            <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">TRUST CENTER</span>
            <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">Enterprise-Grade Security &amp; Compliance</h1>
            <p className="text-white/60 text-[17px]">Opterio is engineered from the ground up with strict data isolation, zero-trust architecture, and continuous compliance monitoring.</p>
          </div>
        </section>
        <section className="py-20 bg-[#F7F7F5]">
          <div className="max-w-5xl mx-auto px-6 grid md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'SOC 2 Type II Certified', desc: 'Audited annually by independent CPA firms covering Security, Availability, and Confidentiality trust criteria.' },
              { icon: Lock,   title: 'End-to-End Encryption', desc: 'All data is encrypted in transit using TLS 1.3 and at rest using AES-256 with KMS key rotation.' },
              { icon: Building, title: 'GDPR & HIPAA Compliant', desc: 'Full compliance tooling, automated data residency options, and signed Business Associate Agreements (BAAs).' },
            ].map((c, i) => (
              <div key={i} className="bg-white border border-[#E5E5E0] rounded-2xl p-8 text-center">
                <c.icon size={36} className="text-yellow mx-auto mb-4" />
                <h3 className="font-bold text-[18px] text-ink mb-2">{c.title}</h3>
                <p className="text-[14px] text-[#595959] leading-relaxed">{c.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </>
    )
  }

  // Default Company page
  return (
    <>
      <section className="bg-ink text-white py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <span className="inline-flex items-center bg-yellow/10 border border-yellow/25 text-yellow text-[11px] font-extrabold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full mb-5">ABOUT OPTERIO</span>
          <h1 className="font-display font-extrabold text-[52px] leading-[1.05] mb-5">We Are Building the Human Defense Layer</h1>
          <p className="text-white/60 text-[17px] leading-relaxed">Opterio was founded to solve the hardest problem in cybersecurity: turning employees from security vulnerabilities into active, alert defenders.</p>
        </div>
      </section>

      <section className="py-20 bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-8">
          <div className="bg-white border border-[#E5E5E0] rounded-2xl p-8">
            <Users size={32} className="text-yellow mb-4" />
            <h3 className="font-bold text-[20px] text-ink mb-3">Human-Centric Design</h3>
            <p className="text-[14px] text-[#595959] leading-relaxed">We respect learners' time. Our 3-minute interactive micro-modules build genuine muscle memory against social engineering without disrupting daily work.</p>
          </div>
          <div className="bg-white border border-[#E5E5E0] rounded-2xl p-8">
            <Shield size={32} className="text-blue-500 mb-4" />
            <h3 className="font-bold text-[20px] text-ink mb-3">Zero-Trust Intelligence</h3>
            <p className="text-[14px] text-[#595959] leading-relaxed">Our simulated attack engine draws directly from live global threat feeds to replicate zero-day social engineering vectors as they emerge.</p>
          </div>
          <div className="bg-white border border-[#E5E5E0] rounded-2xl p-8">
            <Lock size={32} className="text-green-500 mb-4" />
            <h3 className="font-bold text-[20px] text-ink mb-3">Enterprise Privacy</h3>
            <p className="text-[14px] text-[#595959] leading-relaxed">SOC 2 Type II certified, GDPR compliant, and engineered with end-to-end data encryption for global enterprises.</p>
          </div>
        </div>
      </section>

      <section className="bg-navy text-white py-20 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-display font-bold text-[38px] mb-4">Join Us in Securing the Enterprise</h2>
          <p className="text-white/60 text-[16px] mb-8">Discover open career roles or get in touch with our team.</p>
          <div className="flex justify-center gap-4">
            <button onClick={() => navigate('/company/careers')} className="bg-yellow text-ink font-bold text-[15px] px-7 py-3.5 rounded-xl hover:bg-yellow-hover transition-colors">
              View Open Roles
            </button>
            <button onClick={() => navigate('/company/contact')} className="border border-white/25 text-white font-bold text-[15px] px-7 py-3.5 rounded-xl hover:bg-white/10 transition-colors">
              Contact Us
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
