import { Link } from 'react-router-dom'
import { Shield, Globe, Share2, Send, Mail } from 'lucide-react'

const FOOTER_COLUMNS = [
  {
    title: 'Products',
    links: [
      { label: 'Security Training', href: '/products/security-awareness-training' },
      { label: 'Phishing Simulations', href: '/products/phishing-simulations' },
      { label: 'Email Security', href: '/products/email-security' },
      { label: 'AI Governance', href: '/products/ai-governance' },
      { label: 'Compliance Tools', href: '/products' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { label: 'Healthcare & HIPAA', href: '/solutions/healthcare' },
      { label: 'Financial Services', href: '/solutions/finance' },
      { label: 'Technology & SaaS', href: '/solutions/technology' },
      { label: 'Government', href: '/solutions/government' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Security Blog', href: '/resources/blog' },
      { label: 'Deepfake Studio', href: '/resources' },
      { label: 'Phishing Risk Test', href: '/resources' },
      { label: 'Case Studies', href: '/customers' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Opterio', href: '/company' },
      { label: 'Careers', href: '/company/careers' },
      { label: 'Trust Center', href: '/company/trust-center' },
      { label: 'Contact Us', href: '/company/contact' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="bg-ink text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-coral rounded-lg flex items-center justify-center text-ink">
                <Shield size={18} />
              </div>
              <span className="font-display font-extrabold text-xl text-white tracking-tight">Opterio</span>
            </Link>
            <p className="text-xs text-white/60 leading-relaxed mb-6">
              Human Risk Management &amp; Automated Awareness Platform for modern enterprise security teams.
            </p>
            <div className="flex items-center gap-4 text-white/60">
              <a href="#" className="hover:text-coral transition-colors" aria-label="Globe"><Globe size={16} /></a>
              <a href="#" className="hover:text-coral transition-colors" aria-label="Share"><Share2 size={16} /></a>
              <a href="#" className="hover:text-coral transition-colors" aria-label="Send"><Send size={16} /></a>
              <a href="#" className="hover:text-coral transition-colors" aria-label="Email"><Mail size={16} /></a>
            </div>
          </div>

          {/* Links Columns */}
          {FOOTER_COLUMNS.map(col => (
            <div key={col.title}>
              <h4 className="text-xs font-bold uppercase tracking-wider text-coral mb-4">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map(link => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-xs text-white/70 hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Legal & Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-white/50 gap-4">
          <div>&copy; {new Date().getFullYear()} Opterio Inc. All rights reserved.</div>
          <div className="flex items-center gap-6">
            <Link to="/company" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link to="/company" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link to="/company/trust-center" className="hover:text-white transition-colors">Security Statement</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
