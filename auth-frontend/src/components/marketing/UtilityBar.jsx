import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Globe, Search, HelpCircle, User, Shield, ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const LANGUAGES = ['English', 'Deutsch', 'Español', 'Français', 'Português', '日本語']

export default function UtilityBar() {
  const [loginOpen, setLoginOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const [lang, setLang] = useState('English')
  const loginRef = useRef(null)
  const langRef = useRef(null)

  useEffect(() => {
    function handleClick(e) {
      if (loginRef.current && !loginRef.current.contains(e.target)) setLoginOpen(false)
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="w-full bg-ink text-white/60 text-xs font-medium border-b border-white/8">
      <div className="max-w-7xl mx-auto px-6 h-9 flex items-center justify-between">
        {/* Left — trust ticker */}
        <div className="flex items-center gap-3">
          <span className="text-yellow font-bold tracking-wider uppercase text-[11px]">
            TRUSTED BY 500+ SECURITY TEAMS
          </span>
          <span className="text-white/20">•</span>
          <span className="hidden sm:inline">ISO 27001 &amp; SOC 2 Type II Certified</span>
        </div>

        {/* Right — tools */}
        <div className="flex items-center gap-5">
          <Link to="/resources" className="flex items-center gap-1.5 hover:text-white transition-colors">
            <Search size={12} /><span className="hidden sm:inline">Search</span>
          </Link>

          <Link to="/company/contact" className="flex items-center gap-1.5 hover:text-white transition-colors">
            <HelpCircle size={12} /><span className="hidden sm:inline">Support</span>
          </Link>

          {/* Language */}
          <div ref={langRef} className="relative">
            <button
              onClick={() => setLangOpen(p => !p)}
              className="flex items-center gap-1 hover:text-white transition-colors"
            >
              <Globe size={12} />
              <span className="hidden sm:inline">{lang}</span>
              <ChevronDown size={10} className={`transition-transform duration-150 ${langOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {langOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-1 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-lg py-1 min-w-[130px] z-50 text-white"
                >
                  {LANGUAGES.map(l => (
                    <button
                      key={l}
                      onClick={() => { setLang(l); setLangOpen(false) }}
                      className={`w-full text-left px-3 py-1.5 text-xs hover:bg-white/5 hover:text-white transition-colors rounded-lg ${l === lang ? 'text-yellow font-semibold' : ''}`}
                    >
                      {l}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Login — click toggle */}
          <div ref={loginRef} className="relative">
            <button
              onClick={() => setLoginOpen(p => !p)}
              className="flex items-center gap-1.5 bg-yellow/10 text-yellow border border-yellow/25 px-3 py-0.5 rounded-full font-semibold text-[11px] hover:bg-yellow hover:text-ink transition-all duration-150"
            >
              <User size={11} />
              <span>Log in</span>
              <ChevronDown size={10} className={`transition-transform duration-150 ${loginOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {loginOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-2 bg-[#111] border border-white/10 rounded-2xl shadow-2xl p-2 min-w-[220px] z-50 text-white"
                >
                  <Link
                    to="/admin/login"
                    onClick={() => setLoginOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center text-violet-400 flex-shrink-0">
                      <Shield size={15} />
                    </div>
                    <div>
                      <div className="text-white font-bold text-[13px] leading-none mb-0.5">Admin Portal</div>
                      <div className="text-white/40 text-[11px]">Security teams &amp; managers</div>
                    </div>
                  </Link>

                  <div className="h-px bg-white/8 my-1" />

                  <Link
                    to="/app/login"
                    onClick={() => setLoginOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400 flex-shrink-0">
                      <User size={15} />
                    </div>
                    <div>
                      <div className="text-white font-bold text-[13px] leading-none mb-0.5">Training App</div>
                      <div className="text-white/40 text-[11px]">Employees taking courses</div>
                    </div>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
