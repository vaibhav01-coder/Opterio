import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronDown,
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

  // selected answers before submission: { [questionId]: answerId }
  const [selected, setSelected] = useState({})
  // locked result after submission: QuizResult shape or null
  const [result, setResult] = useState(() => loadQuizResult(userId, lesson.id))
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // On mount, try to restore from backend in case localStorage was cleared
  useEffect(() => {
    if (result) return // already have a cached result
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
      .catch(() => {}) // non-critical
  }, [lesson.id])

  if (totalQ === 0) return null

  const answeredCount = Object.keys(selected).length
  const allAnswered = answeredCount === totalQ
  const isLocked = !!result

  // Build a quick lookup: questionId → { selected_answer_id, correct_answer_id, was_correct }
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
      onQuizComplete?.()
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

              {/* Per-question verdict */}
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

      {/* Submit button — only shown before submission */}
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

// ─── LessonSidebar Component ──────────────────────────────────────────────────
function LessonSidebar({
  modules,
  openModuleIds,
  toggleModule,
  completedLessonIds,
  moduleProgress,
  activeLesson,
  setActiveLesson,
}) {
  return (
    <div className="space-y-3 lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto pr-1">
      <h3 className="font-bold text-sm text-ink uppercase tracking-wider px-1">
        Modules &amp; Lessons
      </h3>
      {modules.map((module, mIdx) => {
        const isSimulation = module.module_type === 'simulation'
        const isOpen = openModuleIds.has(module.id)
        const lessons = module.lessons || []
        const completedCount = lessons.filter((l) => completedLessonIds.has(l.id)).length
        const modPct = moduleProgress[module.id]?.completion_percent || 0

        // Simulation Module Branching: Render clean single scenario presentation card
        if (isSimulation) {
          const simLesson = lessons[0]
          const isDone = simLesson ? completedLessonIds.has(simLesson.id) : false
          const isSelected = activeLesson?.id === simLesson?.id

          return (
            <div
              key={module.id}
              className={`bg-white border rounded-2xl p-4 shadow-sm transition-all ${
                isSelected ? 'border-coral ring-1 ring-coral/20' : 'border-black/10 hover:border-black/20'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="px-2 py-0.5 bg-coral/10 text-coral font-bold text-[10px] uppercase tracking-wider rounded-md flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" /> Simulation
                </span>
                <span className="text-[11px] font-bold text-coral">{Math.round(modPct)}%</span>
              </div>
              <h4 className="font-bold text-sm text-ink mb-1">
                Module {mIdx + 1}: {module.title}
              </h4>
              <p className="text-xs text-ink/60 line-clamp-2 mb-3">
                {module.description || 'Interactive phishing scenario evaluation.'}
              </p>

              {simLesson && (
                <button
                  type="button"
                  onClick={() => setActiveLesson(simLesson)}
                  className={`w-full p-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'bg-coral text-white'
                      : 'bg-black/5 hover:bg-black/10 text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Scenario & Decision
                  </span>
                  {isDone ? (
                    <CheckCircle2 className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-sage'}`} />
                  ) : (
                    <ChevronRight className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-ink/60'}`} />
                  )}
                </button>
              )}
            </div>
          )
        }

        // Standard Training Module Accordion
        return (
          <div
            key={module.id}
            className="bg-white border border-black/10 rounded-2xl overflow-hidden shadow-sm"
          >
            <button
              type="button"
              onClick={() => toggleModule(module.id)}
              className="w-full p-4 text-left flex items-center justify-between bg-black/[0.02] hover:bg-black/[0.04] transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm text-ink flex items-center justify-between gap-2 pr-2">
                  <span className="truncate">Module {mIdx + 1}: {module.title}</span>
                  <span className="text-[11px] font-bold text-coral shrink-0">
                    {Math.round(modPct)}%
                  </span>
                </div>
                <div className="text-[11px] text-ink/60 mt-0.5 font-medium">
                  {completedCount}/{lessons.length} lessons complete
                </div>
                {/* Module progress bar */}
                <div className="h-1.5 w-full bg-black/10 rounded-full overflow-hidden mt-2">
                  <motion.div
                    className="h-full bg-coral rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${modPct}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </div>
              <div className="ml-3 shrink-0">
                {isOpen
                  ? <ChevronDown className="w-4 h-4 text-ink/60" />
                  : <ChevronRight className="w-4 h-4 text-ink/60" />}
              </div>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="divide-y divide-black/5"
                >
                  {lessons.length === 0 && (
                    <p className="px-4 py-3 text-[11px] text-ink/40">No lessons yet.</p>
                  )}
                  {lessons.map((lesson, lIdx) => {
                    const isSelected = activeLesson?.id === lesson.id
                    const isDone = completedLessonIds.has(lesson.id)
                    const hasQuiz = (lesson.questions || []).length > 0 || lesson.lesson_type === 'quiz'

                    const isFirstLesson = lIdx === 0
                    const prevLessonDone = lIdx > 0 ? completedLessonIds.has(lessons[lIdx - 1].id) : true
                    const isLocked = !isFirstLesson && !prevLessonDone

                    let rowStyle = 'hover:bg-black/[0.02] text-ink/80'
                    if (isLocked) {
                      rowStyle = 'bg-black/[0.03] text-ink/40 cursor-not-allowed opacity-60'
                    } else if (isSelected) {
                      rowStyle = 'bg-coral/10 text-ink font-bold border-l-4 border-coral shadow-sm'
                    }

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => !isLocked && setActiveLesson(lesson)}
                        className={`w-full p-3.5 text-left flex items-center justify-between text-xs transition-colors ${rowStyle}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {lesson.lesson_type === 'video' ? (
                            <PlayCircle className={`w-4 h-4 shrink-0 ${isLocked ? 'text-ink/30' : 'text-coral'}`} />
                          ) : hasQuiz ? (
                            <HelpCircle className={`w-4 h-4 shrink-0 ${isLocked ? 'text-ink/30' : 'text-sage'}`} />
                          ) : (
                            <FileText className={`w-4 h-4 shrink-0 ${isLocked ? 'text-ink/30' : 'text-ink/60'}`} />
                          )}
                          <span className="line-clamp-1">{lesson.title}</span>
                        </div>

                        <div className="shrink-0 ml-2">
                          {isDone ? (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring' }}
                            >
                              <CheckCircle2 className="w-4 h-4 text-sage" />
                            </motion.div>
                          ) : isLocked ? (
                            <Lock className="w-4 h-4 text-ink/30" />
                          ) : isSelected ? (
                            <span className="w-2 h-2 rounded-full bg-coral inline-block" />
                          ) : null}
                        </div>
                      </button>
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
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
          <div className="rounded-xl overflow-hidden border border-black/10 shadow-sm aspect-video bg-black">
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
          <div className="rounded-xl overflow-hidden border border-black/10 bg-black">
            <video src={rawContent} controls className="w-full h-auto max-h-[450px]" />
          </div>
        )
      }

      return (
        <div className="p-6 bg-slate-900 text-white rounded-xl border border-slate-800 space-y-3 shadow-sm">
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
        <figure className="space-y-2">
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
          className="p-4 bg-black/[0.02] rounded-xl border border-black/5 leading-relaxed text-ink/90 text-sm"
          dangerouslySetInnerHTML={{ __html: sanitized }}
        />
      )
    }
  }
}

// ─── LessonContentViewer Component ───────────────────────────────────────────
function LessonContentViewer({
  activeLesson,
  activeModule,
  completedLessonIds,
  userId,
  handleQuizComplete,
  handleMarkComplete,
  completing,
  flatLessons = [],
  onNavigate,
}) {
  if (!activeLesson) {
    return (
      <div className="lg:col-span-2">
        <EmptyState
          icon={FileText}
          title="Select a Lesson"
          message="Choose a lesson from the left module sidebar to begin training."
        />
      </div>
    )
  }

  const isSimulation = activeModule?.module_type === 'simulation'
  const contentBlocks = activeLesson.content_blocks || []
  const sortedBlocks = [...contentBlocks].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
  )

  const hasQuizBlock = sortedBlocks.some((b) => (b.block_type || '').toLowerCase() === 'quiz')
  const hasQuestions = (activeLesson.questions || []).length > 0
  const hasQuiz = hasQuestions || hasQuizBlock

  // Quiz completion status
  const isQuizSubmitted = !!loadQuizResult(userId, activeLesson.id)
  const isAlreadyCompleted = completedLessonIds.has(activeLesson.id)

  const isQuizGateActive = hasQuiz && !isQuizSubmitted && !isAlreadyCompleted
  const isMarkCompleteDisabled = completing || isAlreadyCompleted || isQuizGateActive

  // Flat sequence navigation calculation
  const currentIdx = flatLessons.findIndex((l) => l.id === activeLesson.id)
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null
  const nextLesson = currentIdx >= 0 && currentIdx < flatLessons.length - 1 ? flatLessons[currentIdx + 1] : null

  const isNextLocked = nextLesson
    ? !completedLessonIds.has(nextLesson.id) && !completedLessonIds.has(activeLesson.id)
    : false

  return (
    <div className="lg:col-span-2">
      <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm space-y-6">
        {/* Simulation framing banner */}
        {isSimulation && (
          <div className="p-4 bg-coral/10 border border-coral/30 rounded-2xl flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-coral shrink-0" />
            <div>
              <h4 className="font-bold text-sm text-ink">Interactive Phishing Simulation</h4>
              <p className="text-xs text-ink/70">
                Analyze the simulated scenario below and select the safest incident response action.
              </p>
            </div>
          </div>
        )}

        {/* Lesson header */}
        <div className="flex items-center justify-between border-b border-black/10 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-coral">
              {isSimulation ? 'Simulation Scenario' : `Lesson ${activeLesson.order_index}`}
            </span>
            <h3 className="font-bold text-xl text-ink mt-0.5">{activeLesson.title}</h3>
          </div>
          {isAlreadyCompleted && (
            <span className="flex items-center gap-1 text-xs font-bold text-sage bg-sage/10 px-3 py-1 rounded-full border border-sage/30">
              <CheckCircle2 className="w-4 h-4" /> {isSimulation ? 'Scenario Evaluated' : 'Complete'}
            </span>
          )}
        </div>

        {/* Lesson content blocks */}
        <div className="space-y-4">
          {sortedBlocks.length > 0 ? (
            sortedBlocks.map((block, bIdx) => (
              <ContentBlockRenderer
                key={block.id || bIdx}
                block={block}
                lesson={activeLesson}
                userId={userId}
                onQuizComplete={handleQuizComplete}
                isSimulation={isSimulation}
              />
            ))
          ) : (
            <div className="p-4 bg-black/[0.02] rounded-xl border border-black/5 leading-relaxed space-y-3 text-sm text-ink/90">
              <p>
                Phishing attacks trick individuals into revealing sensitive information such
                as usernames, passwords, or financial credentials.
              </p>
            </div>
          )}
        </div>

        {/* Quiz — rendered when lesson has questions and no explicit quiz block was in content_blocks */}
        {hasQuestions && !hasQuizBlock && (
          <QuizPanel
            lesson={activeLesson}
            userId={userId}
            onQuizComplete={handleQuizComplete}
            isSimulation={isSimulation}
          />
        )}

        {/* Mark Complete footer */}
        <div className="pt-4 border-t border-black/10 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-1.5 text-xs text-ink/60">
            <Clock className="w-4 h-4 text-coral" />
            Auto-syncing time spent every 30s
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
              onClick={handleMarkComplete}
              disabled={isMarkCompleteDisabled}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
                isAlreadyCompleted
                  ? 'bg-sage/20 text-sage cursor-default border border-sage/30'
                  : isQuizGateActive
                  ? 'bg-black/10 text-ink/40 cursor-not-allowed border border-black/10'
                  : 'btn-primary'
              }`}
            >
              {isAlreadyCompleted ? (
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

        {/* Lesson Navigation Footer: Previous / Next */}
        <div className="pt-4 border-t border-black/10 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={!prevLesson}
            onClick={() => onNavigate?.(prevLesson)}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
              !prevLesson
                ? 'bg-black/5 text-ink/30 cursor-not-allowed border border-black/5'
                : 'bg-black/5 hover:bg-black/10 text-ink border border-black/10'
            }`}
          >
            <ChevronLeft className="w-4 h-4" /> Previous Lesson
          </button>

          {flatLessons.length > 0 && (
            <span className="text-[11px] font-bold text-ink/40">
              Lesson {currentIdx >= 0 ? currentIdx + 1 : 1} of {flatLessons.length}
            </span>
          )}

          <button
            type="button"
            disabled={!nextLesson || isNextLocked}
            onClick={() => onNavigate?.(nextLesson)}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
              !nextLesson || isNextLocked
                ? 'bg-black/5 text-ink/30 cursor-not-allowed border border-black/5'
                : 'btn-primary'
            }`}
            title={isNextLocked ? 'Complete current lesson to unlock next' : ''}
          >
            Next Lesson <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main CourseDetail Component ──────────────────────────────────────────────
export default function CourseDetail() {
  const { id } = useParams()
  const [course, setCourse] = useState(null)
  const [activeLesson, setActiveLesson] = useState(null)
  const [completedLessonIds, setCompletedLessonIds] = useState(new Set())
  const [openModuleIds, setOpenModuleIds] = useState(new Set())
  const [moduleProgress, setModuleProgress] = useState({}) // { [moduleId]: { completion_percent, completed } }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [completing, setCompleting] = useState(false)

  // Time tracking refs
  const startTimeRef = useRef(Date.now())
  const intervalRef = useRef(null)

  // Get current user id from Zustand auth store
  const user = useAuthStore((state) => state.user)
  const userId = user?.id || user?.sub || 'anon'

  // Flat ordered list of all lessons across all modules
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

  const activeModule = React.useMemo(() => {
    if (!activeLesson || !course?.modules) return null
    return course.modules.find((m) => m.id === activeLesson.module_id)
  }, [activeLesson, course])

  const handleNavigate = useCallback((targetLesson) => {
    if (!targetLesson) return
    setActiveLesson(targetLesson)
    setOpenModuleIds((prev) => new Set([...prev, targetLesson.module_id]))
  }, [])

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

      // Build completedLessonIds from lesson-level progress
      const completedSet = new Set()
      if (courseData?.modules) {
        for (const mod of courseData.modules) {
          for (const les of mod.lessons || []) {
            if (les.is_completed) completedSet.add(les.id)
          }
        }
      }
      setCompletedLessonIds(completedSet)

      // Find first incomplete lesson to set as active start, or fallback to first overall
      if (courseData?.modules?.length > 0) {
        let startLesson = null
        let startModuleId = null

        for (const mod of courseData.modules) {
          for (const les of mod.lessons || []) {
            if (!completedSet.has(les.id)) {
              startLesson = les
              startModuleId = mod.id
              break
            }
          }
          if (startLesson) break
        }

        if (!startLesson && courseData.modules[0].lessons?.[0]) {
          startLesson = courseData.modules[0].lessons[0]
          startModuleId = courseData.modules[0].id
        }

        if (startLesson) {
          setActiveLesson(startLesson)
          setOpenModuleIds(new Set([startModuleId]))
        }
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

  useEffect(() => {
    if (!activeLesson?.id) return
    const lessonId = activeLesson.id
    startTimeRef.current = Date.now()

    intervalRef.current = setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000)
      if (elapsedSeconds > 0) {
        startTimeRef.current = Date.now()
        apiClient
          .post(`/api/progress/lesson/${lessonId}/complete`, {
            time_spent_seconds: elapsedSeconds,
          })
          .catch(() => {})
      }
    }, 30000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
      const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000)
      if (elapsedSeconds > 0) {
        apiClient
          .post(`/api/progress/lesson/${lessonId}/complete`, {
            time_spent_seconds: elapsedSeconds,
          })
          .catch(() => {})
      }
    }
  }, [activeLesson?.id])

  const toggleModule = async (modId) => {
    const isOpening = !openModuleIds.has(modId)
    setOpenModuleIds((prev) => {
      const next = new Set(prev)
      if (next.has(modId)) next.delete(modId)
      else next.add(modId)
      return next
    })

    if (isOpening) {
      try {
        const res = await apiClient.get(`/api/modules/${modId}`)
        const modDetail = res.data?.data
        if (modDetail?.lessons) {
          setCompletedLessonIds((prev) => {
            const next = new Set(prev)
            for (const les of modDetail.lessons) {
              if (les.is_completed) next.add(les.id)
            }
            return next
          })
        }
      } catch (err) {
        console.error('Failed to load module detail:', err)
      }
    }
  }

  const refreshModuleProgress = useCallback(async (moduleId) => {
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
    } catch (_) {
      console.error('Failed to refresh module progress after lesson completion:', _)
    }
  }, [id])

  const handleMarkComplete = async () => {
    if (!activeLesson) return
    setCompleting(true)
    try {
      const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000) || 30
      startTimeRef.current = Date.now()
      await apiClient.post(`/api/progress/lesson/${activeLesson.id}/complete`, {
        time_spent_seconds: elapsedSeconds,
      })
      setCompletedLessonIds((prev) => new Set([...prev, activeLesson.id]))
      refreshModuleProgress(activeLesson.module_id)
    } catch (err) {
      console.error('Failed to mark lesson complete:', err)
    } finally {
      setCompleting(false)
    }
  }

  const handleQuizComplete = useCallback(() => {
    if (!activeLesson) return
    setCompletedLessonIds((prev) => new Set([...prev, activeLesson.id]))
    const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000) || 0
    startTimeRef.current = Date.now()
    apiClient
      .post(`/api/progress/lesson/${activeLesson.id}/complete`, {
        time_spent_seconds: elapsedSeconds,
      })
      .then(() => refreshModuleProgress(activeLesson.module_id))
      .catch(() => refreshModuleProgress(activeLesson.module_id))
  }, [activeLesson, refreshModuleProgress])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton shape="card" className="h-16" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton shape="card" className="h-96" />
          <Skeleton shape="card" className="lg:col-span-2 h-96" />
        </div>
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

  const modules = course.modules || []

  // Overall course completion %
  const overallPct = modules.length
    ? Math.round(
        modules.reduce((sum, mod) => sum + (moduleProgress[mod.id]?.completion_percent || 0), 0) /
          modules.length
      )
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link
          to="/employee/courses"
          className="inline-flex items-center gap-2 text-xs font-bold text-ink/70 hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Courses
        </Link>
      </div>

      <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl text-ink">{course.title}</h2>
            <p className="text-xs text-ink/70 mt-1">
              {course.description || 'Complete all modules and lessons to master this course.'}
            </p>
          </div>
          {/* Course-level progress bar */}
          <div className="shrink-0 text-right min-w-[100px]">
            <p className="text-[11px] font-bold text-ink/50 mb-1">{overallPct}% complete</p>
            <div className="h-1.5 w-24 bg-black/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-sage rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${overallPct}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main two-panel layout shell */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <LessonSidebar
          modules={modules}
          openModuleIds={openModuleIds}
          toggleModule={toggleModule}
          completedLessonIds={completedLessonIds}
          moduleProgress={moduleProgress}
          activeLesson={activeLesson}
          setActiveLesson={setActiveLesson}
        />

        <LessonContentViewer
          activeLesson={activeLesson}
          activeModule={activeModule}
          completedLessonIds={completedLessonIds}
          userId={userId}
          handleQuizComplete={handleQuizComplete}
          handleMarkComplete={handleMarkComplete}
          completing={completing}
          flatLessons={flatLessons}
          onNavigate={handleNavigate}
        />
      </div>
    </div>
  )
}
