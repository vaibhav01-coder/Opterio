import { Link, useNavigate } from 'react-router-dom'
import MegaMenu from './MegaMenu'
import {
  BookOpen, Target, Mail, Cpu,
  HeartPulse, Landmark, Laptop, Building2,
  HelpCircle, FileText, Video, Users, Phone, Lock, Briefcase, Shield
} from 'lucide-react'

const PRODUCTS_CONFIG = [
  { icon: BookOpen, title: 'Security Awareness Training', description: 'Micro-lessons tailored for AI threat defense.', href: '/products/security-awareness-training' },
  { icon: Target,   title: 'Phishing Simulations',        description: 'Multi-channel email & SMS drills.', href: '/products/phishing-simulations' },
  { icon: Mail,     title: 'Email Security',              description: 'AI-native inbox threat defense.', href: '/products/email-security' },
  { icon: Cpu,      title: 'AI Governance',               description: 'Monitor & block shadow AI data leaks.', href: '/products/ai-governance' },
]

const SOLUTIONS_CONFIG = [
  { icon: HeartPulse, title: 'Healthcare',       description: 'Patient data & HIPAA audit compliance.', href: '/solutions/healthcare' },
  { icon: Landmark,   title: 'Finance',          description: 'SEC & FINRA cyber governance.', href: '/solutions/finance' },
  { icon: Laptop,     title: 'Technology',       description: 'Developer & cloud credential defense.', href: '/solutions/technology' },
  { icon: Building2,  title: 'Government',       description: 'FedRAMP-aligned public sector security.', href: '/solutions/government' },
]

const LEARN_CONFIG = [
  { icon: FileText,   title: 'Threat Wire & Blog', description: 'Real-time analysis on active attack vectors.', href: '/resources/blog' },
  { icon: Video,      title: 'Deepfake Studio',    description: 'AI voice clone & video phishing drills.', href: '/resources' },
  { icon: HelpCircle, title: 'Resource Library',  description: 'Playbooks, templates & security guides.', href: '/resources' },
]

const COMPANY_CONFIG = [
  { icon: Users,     title: 'About Opterio',     description: 'Our mission to build the human defense layer.', href: '/company' },
  { icon: Briefcase, title: 'Careers',           description: 'Join our engineering & security team.', href: '/company/careers' },
  { icon: Phone,     title: 'Contact Us',        description: 'Talk with our security experts.', href: '/company/contact' },
  { icon: Lock,      title: 'Trust Center',      description: 'SOC 2 Type II & ISO 27001 certifications.', href: '/company/trust-center' },
]

export default function MarketingNav() {
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-black/10">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Left: Brand */}
        <Link
          to="/"
          className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 rounded"
        >
          <div className="w-8 h-8 bg-ink rounded-lg flex items-center justify-center text-coral">
            <Shield size={18} />
          </div>
          <span className="font-display font-bold text-xl text-ink tracking-tight">Opterio</span>
        </Link>

        {/* Center: Mega-Menus & Links */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
          <MegaMenu label="Products" items={PRODUCTS_CONFIG} promo={{ text: 'Explore Platform Suite', action: 'View all', href: '/products' }} />
          <MegaMenu label="Solutions" items={SOLUTIONS_CONFIG} promo={{ text: 'Tailored for your industry', action: 'Browse', href: '/solutions' }} />
          <MegaMenu label="Learn" items={LEARN_CONFIG} />
          <MegaMenu label="Company" items={COMPANY_CONFIG} />
          <Link
            to="/customers"
            className="px-3 py-2 text-sm font-bold text-ink/70 hover:text-ink hover:bg-peach/20 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
          >
            Customers
          </Link>
          <Link
            to="/pricing"
            className="px-3 py-2 text-sm font-bold text-ink/70 hover:text-ink hover:bg-peach/20 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
          >
            Pricing
          </Link>
        </nav>

        {/* Right: Log in & CTA */}
        <div className="flex items-center gap-3">
          <Link
            to="/app/login"
            className="text-sm font-bold text-ink px-3 py-2 hover:text-coral transition-colors focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 rounded"
          >
            Log in
          </Link>
          <button
            onClick={() => navigate('/register')}
            className="btn-primary px-4 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
          >
            Book a demo
          </button>
        </div>
      </div>
    </header>
  )
}
