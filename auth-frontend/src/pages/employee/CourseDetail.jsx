import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  PlayCircle,
  FileText,
  HelpCircle,
  Clock,
  ArrowLeft,
  Check,
  Trophy,
  Lock,
  Mail,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
  Circle,
} from 'lucide-react'
import apiClient from '../../api/client'
import { parseApiError } from '../../utils/parseApiError'
import DOMPurify from 'dompurify'
import Skeleton from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'

import { useAuthStore } from '../../store/authStore'

// ─── localStorage helpers for persisting locked quiz state ───────────────────
const QUIZ_KEY = (userId, lessonId) => `quiz_result_${userId}_${lessonId}`

function saveQuizResult(userId, lessonId, result) {
  try {
    localStorage.setItem(QUIZ_KEY(userId, lessonId), JSON.stringify(result))
  } catch (_) {}
}

function loadQuizResult(userId, lessonId) {
  try {
    const raw = localStorage.getItem(QUIZ_KEY(userId, lessonId))
    return raw ? JSON.parse(raw) : null
  } catch (_) {
    return null
  }
}

// ─── QuizPanel Component ──────────────────────────────────────────────────────
function QuizPanel({ lesson, userId, onQuizComplete, isSimulation = false }) {
  const questions = lesson.questions || []
  const totalQ = questions.length

  const [selected, setSelected] = useState({})
  const [result, setResult] = useState(() => loadQuizResult(userId, lesson.id))
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (result) return
    if (!lesson.id || totalQ === 0) return

    apiClient
      .get(`/api/progress/quiz/attempts?lesson_id=${lesson.id}`)
      .then((res) => {
        const data = res.data?.data
        if (data?.already_submitted && data.results?.length > 0) {
          const restored = {
            total_questions: data.total_questions,
            correct_count: data.correct_count,
            score_percent: data.score_percent,
            results: data.results,
          }
          setResult(restored)
          saveQuizResult(userId, lesson.id, restored)
        }
      })
      .catch(() => {})
  }, [lesson.id])

  if (totalQ === 0) return null

  const answeredCount = Object.keys(selected).length
  const allAnswered = answeredCount === totalQ
  const isLocked = !!result

  const resultMap = {}
  if (result?.results) {
    for (const r of result.results) {
      resultMap[r.question_id] = r
    }
  }

  const handleSelect = (questionId, answerId) => {
    if (isLocked) return
    setSelected((prev) => ({ ...prev, [questionId]: answerId }))
  }

  const handleSubmit = async () => {
    if (!allAnswered || isLocked) return
    setSubmitError('')
    setSubmitting(true)
    try {
      const payload = {
        answers: Object.entries(selected).map(([qId, aId]) => ({
          question_id: Number(qId),
          answer_id: Number(aId),
        })),
      }
      const res = await apiClient.post('/api/progress/quiz/submit', payload)
      const quizResult = res.data?.data
      setResult(quizResult)
      saveQuizResult(userId, lesson.id, quizResult)
      onQuizComplete?.(lesson.id, quizResult)
    } catch (err) {
      setSubmitError(parseApiError(err) || 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const scorePercent = result?.score_percent ?? 0
  const isPassing = scorePercent >= 60

  return (
    <div className="mt-6 pt-6 border-t border-black/10 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-black/10 pb-3">
        <div>
          <h4 className="font-bold text-base text-ink flex items-center gap-2">
            {isSimulation ? (
              <>
                <ShieldAlert className="w-5 h-5 text-coral" />
                Incident Response Decision Point
              </>
            ) : (
              <>
                <HelpCircle className="w-5 h-5 text-coral" />
                Knowledge Check Quiz
              </>
            )}
          </h4>
          {isSimulation && (
            <p className="text-xs text-ink/70 mt-1 font-medium">
              What would you do? Select the safest action to take in response to this scenario.
            </p>
          )}
        </div>
        {!isLocked && totalQ > 0 && (
          <span className="text-[11px] font-bold text-ink/50">
            {answeredCount}/{totalQ} answered
          </span>
        )}
      </div>

      {/* Outcome feedback banner — shown after submission */}
      {isLocked && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            isPassing ? 'bg-sage/10 border-sage/30' : 'bg-rose/10 border-rose/30'
          }`}
        >
          {isPassing ? (
            <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-sage" />
          ) : (
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-rose" />
          )}
          <div className="space-y-1">
            <p className="font-bold text-sm text-ink">
              {isSimulation
                ? isPassing
                  ? 'Safe Action Identified!'
                  : 'High-Risk Action Taken'
                : isPassing
                ? 'Great work!'
                : 'Quiz Complete'}
            </p>
            <p className="text-xs text-ink/80 leading-relaxed">
              {isSimulation
                ? isPassing
                  ? 'Correct — this was a phishing attempt. Reporting the suspicious email protected the organization from potential credential theft.'
                  : 'Unsafe choice — interacting with unverified external links or attachments creates high security exposure. Always verify sender domains or report directly to security.'
                : `You scored ${result.correct_count}/${result.total_questions} (${result.score_percent}%)`}
            </p>
            <p className="text-[11px] text-ink/50 pt-0.5">
              {isSimulation
                ? 'Decision recorded. Your response has been evaluated.'
                : 'This quiz is now locked. Your answers are saved.'}
            </p>
          </div>
        </motion.div>
      )}

      {/* Questions */}
      <div className="space-y-5">
        {questions.map((q, qIdx) => {
          const qResult = resultMap[q.id]

          return (
            <div
              key={q.id}
              className="p-4 bg-black/[0.02] rounded-xl border border-black/5 space-y-3"
            >
              <p className="font-bold text-xs text-ink">
                {isSimulation ? q.question_text : `${qIdx + 1}. ${q.question_text}`}
              </p>

              <div className="space-y-2">
                {q.answers?.map((ans) => {
                  const isChosen = isLocked
                    ? qResult?.selected_answer_id === ans.id
                    : selected[q.id] === ans.id

                  const isCorrectAns = isLocked && qResult?.correct_answer_id === ans.id
                  const isWrongChoice =
                    isLocked && isChosen && !qResult?.was_correct

                  let borderColor = 'border-black/10'
                  let bgColor = 'bg-white'
                  let textColor = 'text-ink'

                  if (isLocked) {
                    if (isCorrectAns) {
                      borderColor = 'border-sage'
                      bgColor = 'bg-sage/10'
                      textColor = 'text-sage font-bold'
                    } else if (isWrongChoice) {
                      borderColor = 'border-rose/40'
                      bgColor = 'bg-rose/10'
                      textColor = 'text-rose font-bold'
                    }
                  } else if (isChosen) {
                    borderColor = 'border-coral'
                    bgColor = 'bg-coral/10'
                    textColor = 'text-ink font-bold'
                  }

                  return (
                    <button
                      key={ans.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => handleSelect(q.id, ans.id)}
                      className={`w-full p-3 text-left rounded-lg text-xs border transition-colors flex items-center justify-between
                        ${borderColor} ${bgColor} ${textColor}
                        ${!isLocked ? 'hover:bg-black/5 cursor-pointer' : 'cursor-default'}
                      `}
                    >
                      <span>{ans.answer_text}</span>
                      {isLocked && isCorrectAns && (
                        <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
                      )}
                      {isLocked && isWrongChoice && (
                        <XCircle className="w-4 h-4 text-rose shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>

              {isLocked && qResult && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`text-[11px] font-bold ${
                    qResult.was_correct ? 'text-sage' : 'text-rose'
                  }`}
                >
                  {qResult.was_correct
                    ? '✓ Safe Action Confirmed'
                    : '✗ Unsafe Action — Security Risk'}
                </motion.p>
              )}
            </div>
          )
        })}
      </div>

      {!isLocked && (
        <div className="space-y-2">
          {submitError && (
            <p className="text-xs text-rose font-medium">{submitError}</p>
          )}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!allAnswered || submitting}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all
                ${
                  allAnswered && !submitting
                    ? isSimulation
                      ? 'btn-primary bg-coral hover:bg-coral/90'
                      : 'btn-primary'
                    : 'bg-black/10 text-ink/40 cursor-not-allowed'
                }`}
            >
              {submitting
                ? 'Submitting...'
                : isSimulation
                ? 'Submit Incident Response'
                : 'Submit Quiz'}
            </button>
            {!allAnswered && (
              <span className="text-[11px] text-ink/50">
                Select an answer choice to submit your response
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── ContentBlockRenderer Component ───────────────────────────────────────────
function ContentBlockRenderer({ block, lesson, userId, onQuizComplete, isSimulation = false }) {
  const blockType = (block.block_type || 'text').toLowerCase()
  const rawContent = block.content || block.body || ''

  switch (blockType) {
    case 'text': {
      const sanitized = DOMPurify.sanitize(rawContent)
      if (isSimulation) {
        return (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden my-4">
            {/* Simulated Email Framing Header */}
            <div className="bg-slate-100 px-5 py-3.5 border-b border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-600" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Simulated Email Message
                  </span>
                </div>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200 uppercase tracking-wider">
                  Unverified External Sender
                </span>
              </div>
              <div className="text-xs space-y-1 pt-1 font-mono text-slate-600">
                <p>
                  <strong className="text-slate-800">From:</strong> IT Support Alert &lt;security-alert@company-update-verify.com&gt;
                </p>
                <p>
                  <strong className="text-slate-800">Subject:</strong> {lesson?.title || 'Security Action Required'}
                </p>
                <p className="text-[11px]">
                  <strong className="text-slate-800">To:</strong> Employee &lt;user@organization.com&gt;
                </p>
              </div>
            </div>
            {/* Email Body Content */}
            <div
              className="p-6 text-slate-800 text-sm leading-relaxed space-y-3 prose max-w-none font-sans"
              dangerouslySetInnerHTML={{ __html: sanitized }}
            />
          </div>
        )
      }
      return (
        <div
          className="p-4 bg-black/[0.02] rounded-xl border border-black/5 leading-relaxed text-ink/90 text-sm space-y-2 prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: sanitized }}
        />
      )
    }

    case 'video': {
      const isYoutube = rawContent.includes('youtube.com') || rawContent.includes('youtu.be')
      const isVimeo = rawContent.includes('vimeo.com')

      if (isYoutube || isVimeo) {
        let embedUrl = rawContent
        if (rawContent.includes('watch?v=')) {
          embedUrl = rawContent.replace('watch?v=', 'embed/')
        }
        return (
          <div className="rounded-xl overflow-hidden border border-black/10 shadow-sm aspect-video bg-black my-4">
            <iframe
              src={embedUrl}
              title={block.title || 'Lesson Video'}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )
      }

      if (rawContent.startsWith('http') || rawContent.endsWith('.mp4') || rawContent.endsWith('.webm')) {
        return (
          <div className="rounded-xl overflow-hidden border border-black/10 bg-black my-4">
            <video src={rawContent} controls className="w-full h-auto max-h-[450px]" />
          </div>
        )
      }

      return (
        <div className="p-6 bg-slate-900 text-white rounded-xl border border-slate-800 space-y-3 shadow-sm my-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-coral/20 flex items-center justify-center text-coral">
              <PlayCircle className="w-6 h-6" />
            </div>
            <div>
              <h5 className="font-bold text-sm">Interactive Video Resource</h5>
              <p className="text-xs text-slate-400 mt-0.5">{rawContent || 'Watch the video material for this lesson.'}</p>
            </div>
          </div>
        </div>
      )
    }

    case 'image': {
      return (
        <figure className="space-y-2 my-4">
          <div className="rounded-xl overflow-hidden border border-black/10 bg-black/[0.02]">
            <img
              src={rawContent}
              alt={block.title || 'Lesson illustration'}
              className="w-full h-auto max-h-[500px] object-cover"
              onError={(e) => {
                e.target.style.display = 'none'
              }}
            />
          </div>
          {block.caption && (
            <figcaption className="text-xs text-center text-ink/60 italic">
              {block.caption}
            </figcaption>
          )}
        </figure>
      )
    }

    case 'quiz': {
      return (
        <QuizPanel
          lesson={lesson}
          userId={userId}
          onQuizComplete={onQuizComplete}
          isSimulation={isSimulation}
        />
      )
    }

    default: {
      const sanitized = DOMPurify.sanitize(rawContent)
      return (
        <div
          className="p-4 bg-black/[0.02] rounded-xl border border-black/5 leading-relaxed text-ink/90 text-sm my-4"
          dangerouslySetInnerHTML={{ __html: sanitized }}
        />
      )
    }
  }
}

// ─── LessonAccordionCard (TryHackMe Style Continuous Accordion) ───────────────
function LessonAccordionCard({
  lesson,
  lessonIndex,
  module,
  isCompleted,
  isLocked,
  isExpanded,
  onToggleExpand,
  userId,
  onMarkComplete,
  onQuizComplete,
  completing,
}) {
  const isSimulation = module?.module_type === 'simulation'
  const lessonRef = useRef(null)
  const [scrollProgress, setScrollProgress] = useState(0)

  // Ambient Progress Rail: calculate scroll progress inside expanded lesson
  useEffect(() => {
    if (!isExpanded || !lessonRef.current) return

    const handleScroll = () => {
      const el = lessonRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const windowHeight = window.innerHeight
      const totalHeight = rect.height

      if (rect.top > windowHeight) {
        setScrollProgress(0)
      } else if (rect.bottom < 0) {
        setScrollProgress(100)
      } else {
        const visibleTop = Math.max(0, windowHeight - rect.top)
        const pct = Math.min(100, Math.max(0, (visibleTop / (totalHeight + windowHeight)) * 100))
        setScrollProgress(pct)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isExpanded])

  const contentBlocks = lesson.content_blocks || []
  const sortedBlocks = [...contentBlocks].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
  )

  const hasQuizBlock = sortedBlocks.some((b) => (b.block_type || '').toLowerCase() === 'quiz')
  const hasQuestions = (lesson.questions || []).length > 0
  const hasQuiz = hasQuestions || hasQuizBlock

  const isQuizSubmitted = !!loadQuizResult(userId, lesson.id)
  const isQuizGateActive = hasQuiz && !isQuizSubmitted && !isCompleted
  const isMarkCompleteDisabled = completing || isCompleted || isQuizGateActive

  return (
    <div
      ref={lessonRef}
      id={`lesson-${lesson.id}`}
      className={`relative bg-white border rounded-2xl overflow-hidden shadow-sm transition-all ${
        isLocked
          ? 'border-black/10 bg-black/[0.02] opacity-75'
          : isCompleted
          ? 'border-sage/40 hover:border-sage'
          : isExpanded
          ? 'border-coral ring-1 ring-coral/20'
          : 'border-black/15 hover:border-black/30'
      }`}
    >
      {/* Ambient Progress Rail: Vertical bar down left edge for expanded active lesson */}
      {isExpanded && !isLocked && (
        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-black/5 overflow-hidden z-10 rounded-l-2xl">
          <motion.div
            className="w-full bg-coral"
            style={{ height: `${isCompleted ? 100 : Math.max(15, scrollProgress)}%` }}
            transition={{ ease: 'easeOut', duration: 0.1 }}
          />
        </div>
      )}

      {/* Accordion Header */}
      <button
        type="button"
        disabled={isLocked}
        onClick={() => !isLocked && onToggleExpand(lesson.id)}
        className={`w-full p-4 pl-6 text-left flex items-center justify-between transition-colors ${
          isLocked
            ? 'cursor-not-allowed bg-black/[0.02]'
            : isExpanded
            ? 'bg-coral/[0.04]'
            : 'hover:bg-black/[0.02]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 pr-2">
          {/* Status Icon */}
          <div className="shrink-0">
            {isCompleted ? (
              <CheckCircle2 className="w-5 h-5 text-sage" />
            ) : isLocked ? (
              <Lock className="w-5 h-5 text-ink/30" />
            ) : isSimulation ? (
              <ShieldAlert className="w-5 h-5 text-coral" />
            ) : lesson.lesson_type === 'video' ? (
              <PlayCircle className="w-5 h-5 text-coral" />
            ) : (
              <FileText className="w-5 h-5 text-ink/60" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink/50">
                {isSimulation ? 'Simulation Scenario' : `Lesson ${lessonIndex + 1}`}
              </span>
              {isCompleted && (
                <span className="text-[10px] font-bold text-sage bg-sage/10 px-2 py-0.5 rounded-full border border-sage/20">
                  Completed
                </span>
              )}
              {isLocked && (
                <span className="text-[10px] font-bold text-ink/40 bg-black/5 px-2 py-0.5 rounded-full">
                  Locked
                </span>
              )}
            </div>
            <h4 className="font-bold text-base text-ink line-clamp-1 mt-0.5">
              {lesson.title}
            </h4>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {!isLocked && (
            <div className="p-1 rounded-lg hover:bg-black/5 text-ink/60">
              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          )}
        </div>
      </button>

      {/* Accordion Body Content */}
      <AnimatePresence initial={false}>
        {isExpanded && !isLocked && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="border-t border-black/10 p-6 pl-8 space-y-6"
          >
            {/* Simulation Special Framing Banner */}
            {isSimulation && (
              <div className="p-4 bg-coral/10 border border-coral/30 rounded-2xl flex items-center gap-3">
                <ShieldAlert className="w-6 h-6 text-coral shrink-0" />
                <div>
                  <h5 className="font-bold text-sm text-ink">Interactive Phishing Simulation</h5>
                  <p className="text-xs text-ink/70 mt-0.5">
                    Evaluate the email scenario below and select the safest incident response action.
                  </p>
                </div>
              </div>
            )}

            {/* Content Blocks */}
            <div className="space-y-4">
              {sortedBlocks.length > 0 ? (
                sortedBlocks.map((block, bIdx) => (
                  <ContentBlockRenderer
                    key={block.id || bIdx}
                    block={block}
                    lesson={lesson}
                    userId={userId}
                    onQuizComplete={(lId, res) => onQuizComplete(lesson.id, res)}
                    isSimulation={isSimulation}
                  />
                ))
              ) : (
                <div className="p-4 bg-black/[0.02] rounded-xl border border-black/5 leading-relaxed text-sm text-ink/90">
                  <p>
                    Phishing attacks trick individuals into revealing sensitive information such
                    as usernames, passwords, or financial credentials.
                  </p>
                </div>
              )}
            </div>

            {/* Standalone Quiz Panel */}
            {hasQuestions && !hasQuizBlock && (
              <QuizPanel
                lesson={lesson}
                userId={userId}
                onQuizComplete={(lId, res) => onQuizComplete(lesson.id, res)}
                isSimulation={isSimulation}
              />
            )}

            {/* Lesson Completion Action Bar */}
            <div className="pt-4 border-t border-black/10 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-1.5 text-xs text-ink/60">
                <Clock className="w-4 h-4 text-coral" />
                Auto-syncing time spent
              </div>

              <div className="flex items-center gap-3">
                {isQuizGateActive && (
                  <span className="text-xs text-amber-700 font-bold flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                    <HelpCircle className="w-4 h-4 shrink-0 text-amber-500" />
                    {isSimulation
                      ? 'Submit your decision response above to finish this simulation'
                      : 'Complete the quiz above to mark this lesson done'}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onMarkComplete(lesson.id, module.id)}
                  disabled={isMarkCompleteDisabled}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
                    isCompleted
                      ? 'bg-sage/20 text-sage cursor-default border border-sage/30'
                      : isQuizGateActive
                      ? 'bg-black/10 text-ink/40 cursor-not-allowed border border-black/10'
                      : 'btn-primary'
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <Check className="w-4 h-4" /> {isSimulation ? 'Simulation Complete' : 'Lesson Completed'}
                    </>
                  ) : completing ? (
                    'Saving...'
                  ) : (
                    'Mark Complete'
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Main CourseDetail Component (Continuous Scroll Player) ───────────────────
export default function CourseDetail() {
  const { id } = useParams()
  const [course, setCourse] = useState(null)
  const [completedLessonIds, setCompletedLessonIds] = useState(new Set())
  const [expandedLessonIds, setExpandedLessonIds] = useState(new Set())
  const [moduleProgress, setModuleProgress] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [completing, setCompleting] = useState(false)

  const startTimeRef = useRef(Date.now())
  const intervalRef = useRef(null)

  const user = useAuthStore((state) => state.user)
  const userId = user?.id || user?.sub || 'anon'

  // Flat ordered list of all lessons
  const flatLessons = React.useMemo(() => {
    if (!course?.modules) return []
    const list = []
    const sortedModules = [...course.modules].sort(
      (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
    )
    for (const mod of sortedModules) {
      const sortedLessons = [...(mod.lessons || [])].sort(
        (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
      )
      for (const les of sortedLessons) {
        list.push({ ...les, module_id: mod.id })
      }
    }
    return list
  }, [course])

  const fetchCourseDetail = useCallback(async (signal) => {
    setLoading(true)
    setError(null)
    try {
      const [courseRes, progRes] = await Promise.all([
        apiClient.get(`/api/courses/${id}`, { signal }),
        apiClient.get(`/api/progress/course/${id}`, { signal }),
      ])

      const courseData = courseRes.data?.data
      setCourse(courseData)

      const completedSet = new Set()
      const allLessons = []
      if (courseData?.modules) {
        const sortedMods = [...courseData.modules].sort(
          (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
        )
        for (const mod of sortedMods) {
          const sortedLes = [...(mod.lessons || [])].sort(
            (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
          )
          for (const les of sortedLes) {
            allLessons.push({ ...les, module_id: mod.id })
            if (les.is_completed) completedSet.add(les.id)
          }
        }
      }
      setCompletedLessonIds(completedSet)

      // Auto-expand first incomplete lesson, or fallback to first overall lesson
      let autoExpandId = null
      for (const les of allLessons) {
        if (!completedSet.has(les.id)) {
          autoExpandId = les.id
          break
        }
      }

      if (!autoExpandId && allLessons[0]) {
        autoExpandId = allLessons[0].id
      }

      if (autoExpandId) {
        setExpandedLessonIds(new Set([autoExpandId]))
      }

      // Build module progress map
      const progData = progRes.data?.data
      const progMap = {}
      if (progData?.modules) {
        for (const m of progData.modules) {
          progMap[m.module_id] = {
            completion_percent: m.completion_percent,
            completed: m.completed,
          }
        }
      }
      setModuleProgress(progMap)
      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      setError(err.response?.data?.detail || err.message || 'Failed to load course details')
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    const controller = new AbortController()
    fetchCourseDetail(controller.signal)
    return () => controller.abort()
  }, [fetchCourseDetail])

  const toggleExpandLesson = (lessonId) => {
    setExpandedLessonIds((prev) => {
      const next = new Set(prev)
      if (next.has(lessonId)) next.delete(lessonId)
      else next.add(lessonId)
      return next
    })
  }

  const refreshModuleProgress = useCallback(async () => {
    try {
      const res = await apiClient.get(`/api/progress/course/${id}`)
      const progData = res.data?.data
      if (progData?.modules) {
        const progMap = {}
        for (const m of progData.modules) {
          progMap[m.module_id] = {
            completion_percent: m.completion_percent,
            completed: m.completed,
          }
        }
        setModuleProgress(progMap)
      }
    } catch (_) {}
  }, [id])

  const handleMarkComplete = async (lessonId, moduleId) => {
    setCompleting(true)
    try {
      const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000) || 30
      startTimeRef.current = Date.now()
      await apiClient.post(`/api/progress/lesson/${lessonId}/complete`, {
        time_spent_seconds: elapsedSeconds,
      })
      setCompletedLessonIds((prev) => new Set([...prev, lessonId]))
      refreshModuleProgress()

      // Auto-expand next lesson in sequence
      const currIdx = flatLessons.findIndex((l) => l.id === lessonId)
      if (currIdx >= 0 && currIdx < flatLessons.length - 1) {
        const nextLesson = flatLessons[currIdx + 1]
        setExpandedLessonIds((prev) => new Set([...prev, nextLesson.id]))
      }
    } catch (err) {
      console.error('Failed to mark lesson complete:', err)
    } finally {
      setCompleting(false)
    }
  }

  const handleQuizComplete = useCallback((lessonId, quizResult) => {
    setCompletedLessonIds((prev) => new Set([...prev, lessonId]))
    const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000) || 0
    startTimeRef.current = Date.now()
    apiClient
      .post(`/api/progress/lesson/${lessonId}/complete`, {
        time_spent_seconds: elapsedSeconds,
      })
      .then(() => refreshModuleProgress())
      .catch(() => refreshModuleProgress())
  }, [refreshModuleProgress])

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton shape="card" className="h-16" />
        <Skeleton shape="card" className="h-48" />
        <Skeleton shape="card" className="h-64" />
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Course Load Error"
        message={error}
        onRetry={() => fetchCourseDetail()}
      />
    )
  }

  if (!course) {
    return (
      <EmptyState
        icon={FileText}
        title="Course Not Found"
        message="The requested course could not be located or assigned to your profile."
      />
    )
  }

  const modules = [...(course.modules || [])].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
  )

  const overallPct = modules.length
    ? Math.min(
        100,
        Math.round(
          modules.reduce((sum, mod) => sum + (moduleProgress[mod.id]?.completion_percent || 0), 0) /
            modules.length
        )
      )
    : 0

  return (
    <div className="min-h-screen bg-[#FBFBFB] -mt-6 -mx-6 text-ink">
      {/* ─── STICKY TOP VIEWPORT PROGRESS BAR (Pinnned to top of screen) ─────────── */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-black/10 shadow-xs px-6 py-3.5 flex items-center justify-between transition-all">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to="/employee/courses"
            className="p-2 rounded-xl bg-black/5 hover:bg-black/10 text-ink/70 hover:text-ink transition-colors shrink-0"
            title="Back to My Courses"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h2 className="font-bold text-sm text-ink truncate">{course.title}</h2>
            <p className="text-[11px] text-ink/60 truncate font-medium">
              Continuous Training & Simulation Player
            </p>
          </div>
        </div>

        {/* Live Course Completion Progress */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <span className="text-xs font-bold text-ink">{overallPct}% Complete</span>
            <div className="w-28 h-2 bg-black/10 rounded-full overflow-hidden mt-1">
              <motion.div
                className="h-full bg-sage rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${overallPct}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ─── MAIN CONTINUOUS SCROLL CONTENT CONTAINER ─────────────────────────── */}
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-10">
        {/* Course Header Hero Banner */}
        <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 bg-coral/10 text-coral font-bold text-[10px] uppercase tracking-wider rounded-md">
                  Security Curriculum
                </span>
              </div>
              <h1 className="font-display font-bold text-2xl text-ink">{course.title}</h1>
              <p className="text-xs text-ink/70 mt-1 leading-relaxed">
                {course.description || 'Master key cybersecurity concepts through continuous hands-on lessons and realistic simulation challenges.'}
              </p>
            </div>
          </div>
        </div>

        {/* ─── TAKE U FORWARD / DSA SHEET STYLE MODULE OVERVIEW LIST ─────────── */}
        <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/10">
            <div>
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                Course Modules Overview
              </h3>
              <p className="text-xs text-ink/60 mt-0.5">
                Curriculum breakdown. Select any module to jump directly to its lessons.
              </p>
            </div>
            <span className="text-xs font-bold text-ink/70 bg-black/5 border border-black/10 px-3 py-1 rounded-full">
              {modules.length} {modules.length === 1 ? 'Module' : 'Modules'}
            </span>
          </div>

          <div className="divide-y divide-black/5 border border-black/10 rounded-xl overflow-hidden bg-white">
            {modules.map((mod, mIdx) => {
              const modPct = Math.min(100, Math.round(moduleProgress[mod.id]?.completion_percent || 0))
              const isComplete = modPct >= 100
              const isStarted = modPct > 0
              const isSimulation = mod.module_type === 'simulation'
              const lessons = mod.lessons || []
              const lessonsCount = lessons.length

              // Sequential module locking:
              // Module is locked if mIdx > 0 and previous module's completion percentage is < 100
              const prevMod = mIdx > 0 ? modules[mIdx - 1] : null
              const prevModPct = prevMod ? Math.round(moduleProgress[prevMod.id]?.completion_percent || 0) : 100
              const isModLocked = mIdx > 0 && prevModPct < 100

              // Difficulty pill styling
              const diff = (mod.difficulty || 'beginner').toLowerCase()
              let diffBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200'
              if (diff === 'intermediate') diffBadgeClass = 'bg-amber-50 text-amber-700 border-amber-200'
              if (diff === 'advanced') diffBadgeClass = 'bg-rose-50 text-rose-700 border-rose-200'

              const handleRowClick = () => {
                if (isModLocked) return
                if (lessonsCount > 0) {
                  const targetLesson = lessons.find((l) => !completedLessonIds.has(l.id)) || lessons[0]
                  if (targetLesson && !expandedLessonIds.has(targetLesson.id)) {
                    setExpandedLessonIds((prev) => new Set([...prev, targetLesson.id]))
                  }
                }
                setTimeout(() => {
                  const el = document.getElementById(`module-${mod.id}`)
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                }, 50)
              }

              return (
                <div
                  key={mod.id}
                  onClick={handleRowClick}
                  className={`p-4 flex items-center justify-between gap-4 transition-colors ${
                    isModLocked
                      ? 'bg-black/[0.02] opacity-60 cursor-not-allowed'
                      : 'hover:bg-black/[0.02] cursor-pointer bg-white'
                  }`}
                >
                  {/* Left: Status Icon & Details */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Status Indicator Circle */}
                    <div className="shrink-0">
                      {isModLocked ? (
                        <div className="w-6 h-6 rounded-full bg-black/5 flex items-center justify-center text-ink/40">
                          <Lock className="w-3.5 h-3.5" />
                        </div>
                      ) : isComplete ? (
                        <div className="w-6 h-6 rounded-full bg-sage/20 text-sage flex items-center justify-center border border-sage/40">
                          <CheckCircle2 className="w-4 h-4 text-sage" />
                        </div>
                      ) : isStarted ? (
                        <div className="w-6 h-6 rounded-full bg-coral/10 text-coral flex items-center justify-center border border-coral/40">
                          <Clock className="w-3.5 h-3.5 text-coral animate-pulse" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full border-2 border-black/20 bg-white" />
                      )}
                    </div>

                    {/* Module Title & Metadata Badges */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink/40">
                          Module {mIdx + 1}
                        </span>

                        {/* Difficulty Tag */}
                        <span className={`text-[10px] font-bold capitalize px-2 py-0.5 rounded-md border ${diffBadgeClass}`}>
                          {diff}
                        </span>

                        {/* Simulation Badge */}
                        {isSimulation && (
                          <span className="text-[10px] font-bold text-coral bg-coral/10 border border-coral/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3 shrink-0" />
                            Simulation
                          </span>
                        )}
                      </div>

                      <h4 className={`font-bold text-sm line-clamp-1 ${isModLocked ? 'text-ink/50' : 'text-ink'}`}>
                        {mod.title}
                      </h4>
                    </div>
                  </div>

                  {/* Right: Lesson Count & Action Button */}
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right hidden sm:block">
                      <span className="text-xs font-bold text-ink/70 block">
                        {lessonsCount} {lessonsCount === 1 ? 'lesson' : 'lessons'}
                      </span>
                      <span className="text-[11px] font-semibold text-ink/40">
                        {isModLocked ? 'Locked' : `${modPct}% complete`}
                      </span>
                    </div>

                    <div className="shrink-0 flex items-center gap-1">
                      {isModLocked ? (
                        <span className="text-ink/40 text-[11px] font-semibold bg-black/5 px-2.5 py-1 rounded-lg flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Locked
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRowClick()
                          }}
                          className="px-3 py-1.5 rounded-lg bg-black/5 hover:bg-coral/10 hover:text-coral text-ink/80 flex items-center gap-1 transition-colors text-xs font-bold"
                        >
                          {isComplete ? 'Review' : isStarted ? 'Continue' : 'Start'}
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Modules & Accordion Lessons Continuous Scroll Feed */}
        <div className="space-y-8">
          {modules.map((module, mIdx) => {
            const isSimulation = module.module_type === 'simulation'
            const lessons = [...(module.lessons || [])].sort(
              (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
            )
            const modPct = Math.min(100, Math.round(moduleProgress[module.id]?.completion_percent || 0))

            return (
              <div key={module.id} id={`module-${module.id}`} className="space-y-4 pt-4">
                {/* Module Header Bar */}
                <div className="flex items-center justify-between pb-2 border-b border-black/10">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-coral">
                      Module {mIdx + 1}
                    </span>
                    {isSimulation && (
                      <span className="px-2 py-0.5 bg-coral/10 text-coral font-bold text-[10px] uppercase tracking-wider rounded-md flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> Simulation
                      </span>
                    )}
                    <h3 className="font-bold text-lg text-ink">{module.title}</h3>
                  </div>
                  <span className="text-xs font-bold text-ink/60 bg-white border border-black/10 px-3 py-1 rounded-full">
                    {modPct}% Complete
                  </span>
                </div>

                {/* Lessons Accordion Stack */}
                <div className="space-y-4">
                  {lessons.length === 0 ? (
                    <div className="p-4 bg-white border border-black/10 rounded-2xl text-xs text-ink/50 text-center">
                      No lessons authored for this module yet.
                    </div>
                  ) : (
                    lessons.map((lesson) => {
                      const globalIdx = flatLessons.findIndex((l) => l.id === lesson.id)
                      const isFirstOverall = globalIdx === 0
                      const prevLesson = globalIdx > 0 ? flatLessons[globalIdx - 1] : null
                      const prevLessonDone = prevLesson ? completedLessonIds.has(prevLesson.id) : true

                      // Sequential locking logic
                      const isLocked = !isFirstOverall && !prevLessonDone
                      const isCompleted = completedLessonIds.has(lesson.id)
                      const isExpanded = expandedLessonIds.has(lesson.id)

                      return (
                        <LessonAccordionCard
                          key={lesson.id}
                          lesson={lesson}
                          lessonIndex={globalIdx >= 0 ? globalIdx : 0}
                          module={module}
                          isCompleted={isCompleted}
                          isLocked={isLocked}
                          isExpanded={isExpanded}
                          onToggleExpand={toggleExpandLesson}
                          userId={userId}
                          onMarkComplete={handleMarkComplete}
                          onQuizComplete={handleQuizComplete}
                          completing={completing}
                        />
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
