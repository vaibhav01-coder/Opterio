import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, Send, X, Minimize2, Maximize2, Sparkles, HelpCircle, Shield, BookOpen, AlertCircle, RefreshCw } from 'lucide-react'
import apiClient from '../api/client'
import ErrorState from './ErrorState'

const DOMAIN_KNOWLEDGE = [
  {
    keywords: ['phish', 'email', 'suspicious', 'fake', 'scam'],
    answer: "Phishing is a social engineering attack where malicious actors impersonate trusted entities (via email, SMS, or voice) to steal credentials or sensitive data. If you receive a suspicious email, do not click any links or open attachments — report it immediately via your email client's security ribbon.",
    sources: ['Opterio KB: Email Security Best Practices', 'NIST SP 800-177']
  },
  {
    keywords: ['score', 'risk', 'calculate', 'rating', 'points'],
    answer: "Your Human Risk Score (0–100) is calculated in real-time based on three main metrics: 1) Completion rate of assigned training modules, 2) Quiz accuracy, and 3) Resilience demonstrated during phishing simulation campaigns.",
    sources: ['Opterio Risk Scoring Engine v2', 'ISO/IEC 27001 Human Risk Standard']
  },
  {
    keywords: ['password', 'mfa', 'auth', 'login', '2fa'],
    answer: "Strong security starts with passphrases of at least 14+ characters, combined with hardware or app-based Multi-Factor Authentication (MFA). Never reuse passwords across corporate and personal accounts.",
    sources: ['NIST SP 800-63B Authentication Guidelines', 'Opterio Identity SOP']
  },
  {
    keywords: ['simulation', 'click', 'test email', 'failed', 'link'],
    answer: "Opterio phishing simulations are safe, simulated tests designed to build muscle memory. If you click a simulation link, no harm is done — you will be shown a brief 60-second micro-learning card explaining the indicators you missed.",
    sources: ['Opterio Simulation & Coaching Engine']
  },
  {
    keywords: ['course', 'module', 'training', 'learn', 'assigned'],
    answer: "Assigned training modules can be accessed directly from your Employee Dashboard under 'My Courses'. Completing modules on schedule maintains your organization's compliance baseline and improves your individual security rating.",
    sources: ['Opterio LMS Framework']
  }
]

const STATIC_FAQ = [
  {
    q: "What is Sentinel AI?",
    a: "Sentinel AI is Opterio's automated security awareness coach. It guides employees through risk scores, answers compliance questions, and recommends micro-learning modules based on threat telemetry."
  },
  {
    q: "How does Opterio reduce human risk?",
    a: "Opterio combines continuous phishing simulations, behavioral scoring, and interactive micro-learning to train employees against real-world social engineering tactics."
  },
  {
    q: "Do I need an account to use Sentinel?",
    a: "Interactive session recording and personalized risk guidance require an active employee login. Public site visitors can browse common security FAQs above."
  },
  {
    q: "Is employee simulation data confidential?",
    a: "Yes. All interaction data is encrypted at rest (AES-256) and in transit (TLS 1.3), strictly isolated per organization tenant."
  }
]

function findBestAnswer(query) {
  const q = query.toLowerCase()
  for (const item of DOMAIN_KNOWLEDGE) {
    if (item.keywords.some(k => q.includes(k))) {
      return { text: item.answer, sources: item.sources }
    }
  }
  return {
    text: "Sentinel AI grounds all answers in security awareness standards. For your query, make sure to follow your organization's security policy, keep software updated, and complete your quarterly micro-learning modules.",
    sources: ['Opterio Security Knowledge Base', 'CIS Critical Security Controls']
  }
}

export default function SentinelChat({
  context = 'authenticated',
  layout = 'floating',
  onClose,
}) {
  const [open, setOpen] = useState(layout === 'full')
  const [fullPage, setFullPage] = useState(layout === 'full')
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState(null)
  const [loadingSession, setLoadingSession] = useState(false)
  const [error, setError] = useState(null)
  const [activeFaq, setActiveFaq] = useState(null)
  
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: context === 'authenticated'
        ? "Hello! I'm Sentinel, your Opterio AI security coach. Ask me anything about phishing, your security score, or assigned training."
        : "Welcome to Opterio! I'm Sentinel AI. Select a common question below or sign in to start a personalized security coaching session.",
      sources: ['Opterio AI Assistant'],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ])
  const [typing, setTyping] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  // Verify / initialize backend session when authenticated
  const initSession = async () => {
    if (context !== 'authenticated' || sessionId) return
    setLoadingSession(true)
    setError(null)
    try {
      const res = await apiClient.post('/chat/sessions')
      if (res.data && res.data.id) {
        setSessionId(res.data.id)
      }
    } catch (err) {
      console.error('Failed to create chat session:', err)
      setError('Could not connect to Sentinel backend services. Please try again.')
    } finally {
      setLoadingSession(false)
    }
  }

  useEffect(() => {
    if (open && context === 'authenticated' && !sessionId) {
      initSession()
    }
  }, [open, context])

  const handleSend = async (textToSend = input) => {
    const text = textToSend.trim()
    if (!text || typing) return

    setInput('')
    setError(null)

    const userMsg = {
      role: 'user',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    setMessages(prev => [...prev, userMsg])
    setTyping(true)

    // Ensure session exists if authenticated
    if (context === 'authenticated' && !sessionId) {
      try {
        const res = await apiClient.post('/chat/sessions')
        if (res.data?.id) setSessionId(res.data.id)
      } catch (err) {
        setTyping(false)
        setError('Failed to establish chat session with server.')
        return
      }
    }

    // Simulate typing delay for AI grounding response
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 500))

    const responseMatch = findBestAnswer(text)
    const assistantMsg = {
      role: 'assistant',
      text: responseMatch.text,
      sources: responseMatch.sources,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    setTyping(false)
    setMessages(prev => [...prev, assistantMsg])
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const isFullLayout = layout === 'full'

  // Standard container style for floating mode
  const floatingPanelStyle = !isFullLayout && !fullPage ? {} : {
    position: 'fixed',
    inset: isFullLayout ? '0' : '20px',
    borderRadius: isFullLayout ? '0' : 'var(--radius-xl)',
    zIndex: 600,
    background: '#fff',
    boxShadow: 'var(--shadow-xl)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  }

  if (isFullLayout) {
    return (
      <div className="w-full h-full flex flex-col bg-white border border-black/10 rounded-2xl overflow-hidden shadow-xs">
        {/* Full-page Header */}
        <div className="px-6 py-4 bg-ink text-white flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                Sentinel AI Security Coach
                <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Live
                </span>
              </h2>
              <p className="text-xs text-white/60">Grounded in Opterio Threat Intelligence & Security Frameworks</p>
            </div>
          </div>

          {sessionId && (
            <div className="text-xs text-white/50 font-mono bg-white/5 px-3 py-1 rounded-lg border border-white/10">
              Session #{sessionId}
            </div>
          )}
        </div>

        {/* Full-page Body */}
        {error ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <ErrorState
              title="Sentinel Assistant Unavailable"
              message={error}
              onRetry={initSession}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 bg-[#FBFBFB]">
            {/* Message History */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((m, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-lg bg-ink text-amber-400 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                      <Bot size={16} />
                    </div>
                  )}

                  <div className={`max-w-[75%] space-y-1.5 ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`p-4 rounded-2xl text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-ink text-white rounded-tr-xs shadow-xs'
                          : 'bg-white border border-black/10 text-ink rounded-tl-xs shadow-xs'
                      }`}
                    >
                      {m.text}
                    </div>

                    {/* Sources / Citations */}
                    {m.sources && m.sources.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.sources.map((src, sIdx) => (
                          <span
                            key={sIdx}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-black/5 text-ink/70 border border-black/10"
                          >
                            <BookOpen size={10} className="text-amber-600" />
                            {src}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className={`text-[10px] text-ink/40 font-mono ${m.role === 'user' ? 'text-right' : 'text-left'}`}>
                      {m.time}
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* Typing Indicator */}
              {typing && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-3 items-center"
                >
                  <div className="w-8 h-8 rounded-lg bg-ink text-amber-400 flex items-center justify-center shrink-0 shadow-xs">
                    <Sparkles size={16} />
                  </div>
                  <div className="px-4 py-3 bg-white border border-black/10 rounded-2xl rounded-tl-xs text-xs text-ink/60 flex items-center gap-2">
                    <span className="font-medium">Sentinel is thinking</span>
                    <span className="flex gap-1">
                      <motion.span
                        animate={{ opacity: [0.2, 1, 0.2] }}
                        transition={{ repeat: Infinity, duration: 1.2, delay: 0 }}
                        className="w-1.5 h-1.5 rounded-full bg-amber-500"
                      />
                      <motion.span
                        animate={{ opacity: [0.2, 1, 0.2] }}
                        transition={{ repeat: Infinity, duration: 1.2, delay: 0.2 }}
                        className="w-1.5 h-1.5 rounded-full bg-amber-500"
                      />
                      <motion.span
                        animate={{ opacity: [0.2, 1, 0.2] }}
                        transition={{ repeat: Infinity, duration: 1.2, delay: 0.4 }}
                        className="w-1.5 h-1.5 rounded-full bg-amber-500"
                      />
                    </span>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts */}
            <div className="px-6 py-2 bg-white border-t border-black/5 flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] font-bold text-ink/40 uppercase tracking-wider shrink-0 flex items-center gap-1">
                <HelpCircle size={12} /> Prompts:
              </span>
              {['What is phishing?', 'How is my risk score calculated?', 'What if I click a test link?', 'How do I use MFA?'].map((qText, qIdx) => (
                <button
                  key={qIdx}
                  onClick={() => handleSend(qText)}
                  disabled={typing}
                  className="px-3 py-1 rounded-full text-xs bg-black/5 hover:bg-black/10 text-ink/80 border border-black/10 whitespace-nowrap transition-colors"
                >
                  {qText}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="p-4 bg-white border-t border-black/10 flex items-center gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Sentinel about cybersecurity, risk scores, or training..."
                disabled={typing}
                className="flex-1 px-4 py-3 rounded-xl bg-[#FBFBFB] border border-black/10 text-sm text-ink focus:outline-none focus:border-ink transition-colors"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || typing}
                className="w-11 h-11 rounded-xl bg-ink text-white flex items-center justify-center hover:bg-black/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // Floating Mode
  return (
    <>
      {/* Floating launcher button */}
      {!open && (
        <motion.button
          onClick={() => setOpen(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-full bg-ink text-white font-bold text-sm shadow-xl flex items-center gap-2.5 border border-white/20 hover:bg-black transition-colors"
          title="Open Sentinel AI Assistant"
        >
          <div className="w-7 h-7 rounded-full bg-amber-400/20 text-amber-400 flex items-center justify-center">
            <Sparkles size={16} />
          </div>
          <span>Ask Sentinel AI</span>
        </motion.button>
      )}

      {/* Floating Chat Window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed bottom-6 right-6 z-50 w-96 max-w-[calc(100vw-32px)] h-[520px] bg-white rounded-2xl shadow-2xl border border-black/10 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-ink text-white flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center">
                  <Sparkles size={15} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-white">Sentinel AI</h3>
                  <p className="text-[10px] text-white/60">
                    {context === 'anonymous' ? 'Public Visitor Mode (FAQ)' : 'Live AI Security Coach'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setOpen(false)
                    if (onClose) onClose()
                  }}
                  className="p-1 text-white/60 hover:text-white rounded-md transition-colors"
                  title="Close"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Content Body */}
            {context === 'anonymous' ? (
              /* Anonymous Static FAQ Fallback */
              <div className="flex-1 flex flex-col p-4 bg-[#FBFBFB] overflow-y-auto space-y-3">
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-ink/80 flex items-start gap-2">
                  <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-ink">Visitor Demo Mode</span>
                    Interactive AI session logging requires an employee login. Explore common questions below or sign in to start a live session.
                  </div>
                </div>

                <div className="text-xs font-bold text-ink/50 uppercase tracking-wider px-1">
                  Frequently Asked Questions
                </div>

                <div className="space-y-2">
                  {STATIC_FAQ.map((faq, idx) => (
                    <div
                      key={idx}
                      className="bg-white border border-black/10 rounded-xl overflow-hidden transition-all shadow-2xs"
                    >
                      <button
                        onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                        className="w-full px-3 py-2.5 text-left text-xs font-bold text-ink flex items-center justify-between hover:bg-black/5 transition-colors"
                      >
                        <span>{faq.q}</span>
                        <span className="text-ink/40 font-mono text-sm">{activeFaq === idx ? '−' : '+'}</span>
                      </button>
                      {activeFaq === idx && (
                        <div className="px-3 pb-3 text-xs text-ink/70 leading-relaxed border-t border-black/5 pt-2 bg-[#FBFBFB]">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : error ? (
              <div className="flex-1 flex items-center justify-center p-4">
                <ErrorState
                  title="Session Failed"
                  message={error}
                  onRetry={initSession}
                />
              </div>
            ) : (
              /* Authenticated Live Mode */
              <div className="flex-1 flex flex-col min-h-0 bg-[#FBFBFB]">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {m.role === 'assistant' && (
                        <div className="w-7 h-7 rounded-lg bg-ink text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                          <Bot size={14} />
                        </div>
                      )}

                      <div className={`max-w-[80%] space-y-1 ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`p-3 rounded-xl text-xs leading-relaxed ${
                            m.role === 'user'
                              ? 'bg-ink text-white rounded-tr-xs shadow-2xs'
                              : 'bg-white border border-black/10 text-ink rounded-tl-xs shadow-2xs'
                          }`}
                        >
                          {m.text}
                        </div>

                        {m.sources && m.sources.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {m.sources.map((src, sIdx) => (
                              <span
                                key={sIdx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-medium bg-black/5 text-ink/60 border border-black/10"
                              >
                                <BookOpen size={9} className="text-amber-600" />
                                {src}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {typing && (
                    <div className="flex gap-2 items-center text-xs text-ink/50 pl-1">
                      <Sparkles size={14} className="text-amber-500 animate-spin" />
                      <span>Sentinel is thinking...</span>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-3 bg-white border-t border-black/10 flex items-center gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask Sentinel anything..."
                    disabled={typing}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#FBFBFB] border border-black/10 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || typing}
                    className="p-2 rounded-lg bg-ink text-white hover:bg-black disabled:opacity-40 transition-colors"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
