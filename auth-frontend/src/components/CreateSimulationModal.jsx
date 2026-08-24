import React, { useState } from 'react'
import { AlertTriangle, Check, ArrowRight, ArrowLeft } from 'lucide-react'
import DOMPurify from 'dompurify'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import apiClient from '../api/client'
import { parseApiError } from '../utils/parseApiError'
import { useToast } from './Toast'
import Modal from './Modal'
import Stepper from './Stepper'

const STEP_TITLES = [
  { id: 0, title: '1. Scenario' },
  { id: 1, title: '2. Question' },
  { id: 2, title: '3. Answers' },
]

const simulationSchema = z.object({
  title: z.string().min(1, 'Simulation title is required'),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  description: z.string().optional().default(''),
  scenarioHtml: z.string().min(1, 'Scenario email/message content is required'),
  questionText: z.string().min(1, 'Decision question text is required'),
  answers: z
    .array(
      z.object({
        text: z.string(),
        isCorrect: z.boolean(),
      })
    )
    .refine(
      (ansList) => {
        const nonCustom = ansList.filter((a) => a.text.trim().length > 0)
        return nonCustom.length >= 2
      },
      { message: 'Please provide at least 2 non-empty answer choices.' }
    )
    .refine(
      (ansList) => {
        const nonCustom = ansList.filter((a) => a.text.trim().length > 0)
        const correctCount = nonCustom.filter((a) => a.isCorrect).length
        return correctCount === 1
      },
      { message: 'Please select exactly one correct/safe action.' }
    ),
})

export default function CreateSimulationModal({ isOpen, onClose, courseId, orderIndex, onCreated }) {
  const [currentStep, setCurrentStep] = useState(0)
  const [formError, setFormError] = useState('')
  const [rollbackStatus, setRollbackStatus] = useState('')

  let addToast = null
  try {
    const toastCtx = useToast()
    addToast = toastCtx?.addToast
  } catch (e) {
    // ToastProvider context optional fallback
  }

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(simulationSchema),
    defaultValues: {
      title: '',
      difficulty: 'intermediate',
      description: '',
      scenarioHtml: '',
      questionText: '',
      answers: [
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
      ],
    },
  })

  const watchedAnswers = watch('answers')

  const resetWizard = () => {
    setCurrentStep(0)
    setFormError('')
    setRollbackStatus('')
    reset({
      title: '',
      difficulty: 'intermediate',
      description: '',
      scenarioHtml: '',
      questionText: '',
      answers: [
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
      ],
    })
  }

  const handleClose = () => {
    if (isSubmitting) return
    resetWizard()
    onClose()
  }

  const handleNext = async () => {
    setFormError('')
    if (currentStep === 0) {
      const valid = await trigger(['title', 'difficulty', 'description', 'scenarioHtml'])
      if (valid) setCurrentStep(1)
    } else if (currentStep === 1) {
      const valid = await trigger(['questionText'])
      if (valid) setCurrentStep(2)
    }
  }

  const handleBack = () => {
    setFormError('')
    setCurrentStep((prev) => Math.max(prev - 1, 0))
  }

  const handleCorrectSelect = (index) => {
    const current = getValues('answers') || []
    const updated = current.map((ans, idx) => ({
      ...ans,
      isCorrect: idx === index,
    }))
    setValue('answers', updated, { shouldValidate: true })
  }

  const handleAnswerChange = (index, value) => {
    const current = getValues('answers') || []
    const updated = current.map((ans, idx) =>
      idx === index ? { ...ans, text: value } : ans
    )
    setValue('answers', updated, { shouldValidate: true })
  }

  const onSubmitSimulation = async (data) => {
    setFormError('')
    setRollbackStatus('')

    let createdModuleId = null
    let createdLessonId = null
    let createdTextBlockId = null
    let createdQuizBlockId = null
    let createdQuestionId = null
    const createdAnswerIds = []

    // DOMPurify sanitization applied specifically to admin-authored scenario HTML content
    const sanitizedScenarioHtml = DOMPurify.sanitize(data.scenarioHtml.trim())

    try {
      // 1. Create Module (module_type: 'simulation')
      const modRes = await apiClient.post('/api/modules/', {
        course_id: courseId,
        title: data.title.trim(),
        description: data.description?.trim() || null,
        difficulty: data.difficulty,
        module_type: 'simulation',
        order_index: orderIndex,
        is_published: true,
        is_active: true,
      })
      const createdModule = modRes.data?.data
      if (!createdModule?.id) throw new Error('Failed to obtain module ID')
      createdModuleId = createdModule.id

      // 2. Create Scenario Lesson
      const lesRes = await apiClient.post('/api/lessons/', {
        module_id: createdModuleId,
        title: 'Scenario & Decision Point',
        lesson_type: 'reading',
        order_index: 1,
        is_published: true,
      })
      const createdLesson = lesRes.data?.data
      if (!createdLesson?.id) throw new Error('Failed to obtain lesson ID')
      createdLessonId = createdLesson.id

      // 3. Create Text ContentBlock (Sanitized Scenario Presentation)
      const textBlockRes = await apiClient.post(`/api/lessons/${createdLessonId}/content-blocks/`, {
        lesson_id: createdLessonId,
        block_type: 'text',
        content: sanitizedScenarioHtml,
        order_index: 1,
      })
      const createdTextBlock = textBlockRes.data?.data
      if (!createdTextBlock?.id) throw new Error('Failed to create scenario text block')
      createdTextBlockId = createdTextBlock.id

      // 4. Create Quiz ContentBlock
      const quizBlockRes = await apiClient.post(`/api/lessons/${createdLessonId}/content-blocks/`, {
        lesson_id: createdLessonId,
        block_type: 'quiz',
        content: 'Phishing Scenario Decision Point',
        order_index: 2,
      })
      const createdQuizBlock = quizBlockRes.data?.data
      if (!createdQuizBlock?.id) throw new Error('Failed to create quiz content block')
      createdQuizBlockId = createdQuizBlock.id

      // 5. Create Quiz Question
      const qRes = await apiClient.post('/api/quiz-questions/', {
        module_id: createdModuleId,
        lesson_id: createdLessonId,
        content_block_id: createdQuizBlockId,
        question_text: data.questionText.trim(),
        order_index: 1,
        is_published: true,
      })
      const createdQuestion = qRes.data?.data
      if (!createdQuestion?.id) throw new Error('Failed to create decision question')
      createdQuestionId = createdQuestion.id

      // 6. Create Quiz Answers for valid non-empty choices
      const validChoices = data.answers.filter((a) => a.text.trim().length > 0)
      for (const ans of validChoices) {
        const ansRes = await apiClient.post(`/api/quiz-questions/${createdQuestionId}/answers`, {
          question_id: createdQuestionId,
          answer_text: ans.text.trim(),
          is_correct: ans.isCorrect,
        })
        if (ansRes.data?.data?.id) {
          createdAnswerIds.push(ansRes.data.data.id)
        }
      }

      // Success notification
      if (addToast) {
        addToast({
          title: 'Simulation Module Created',
          message: `"${data.title}" was successfully created with scenario and decision question.`,
          type: 'success',
        })
      }

      if (onCreated) onCreated(createdModule)
      resetWizard()
      onClose()
    } catch (err) {
      console.error('Simulation Creation Dispatch Failed:', err)
      const apiErrStr = parseApiError(err, setError)
      const errorMessage = apiErrStr || err.message || 'Creation sequence failed'

      // Execute Automated Sequential Rollback in reverse order
      const rollbackLog = []
      let rollbackFailed = false

      if (createdQuestionId) {
        try {
          await apiClient.delete(`/api/quiz-questions/${createdQuestionId}`)
          rollbackLog.push(`Deleted quiz question #${createdQuestionId}`)
        } catch (rbErr) {
          rollbackFailed = true
          rollbackLog.push(`Failed to delete quiz question #${createdQuestionId}`)
        }
      }

      if (createdQuizBlockId) {
        try {
          await apiClient.delete(`/api/lessons/content-blocks/${createdQuizBlockId}`)
          rollbackLog.push(`Deleted quiz block #${createdQuizBlockId}`)
        } catch (rbErr) {
          rollbackFailed = true
          rollbackLog.push(`Failed to delete quiz block #${createdQuizBlockId}`)
        }
      }

      if (createdTextBlockId) {
        try {
          await apiClient.delete(`/api/lessons/content-blocks/${createdTextBlockId}`)
          rollbackLog.push(`Deleted scenario text block #${createdTextBlockId}`)
        } catch (rbErr) {
          rollbackFailed = true
          rollbackLog.push(`Failed to delete scenario text block #${createdTextBlockId}`)
        }
      }

      if (createdLessonId) {
        try {
          await apiClient.delete(`/api/lessons/${createdLessonId}`)
          rollbackLog.push(`Deleted lesson #${createdLessonId}`)
        } catch (rbErr) {
          rollbackFailed = true
          rollbackLog.push(`Failed to delete lesson #${createdLessonId}`)
        }
      }

      if (createdModuleId) {
        try {
          await apiClient.delete(`/api/modules/${createdModuleId}`)
          rollbackLog.push(`Deleted module #${createdModuleId}`)
        } catch (rbErr) {
          rollbackFailed = true
          rollbackLog.push(`Failed to delete module #${createdModuleId}`)
        }
      }

      let rollbackNotice = ''
      if (rollbackLog.length > 0) {
        if (!rollbackFailed) {
          rollbackNotice = ` (Automated Rollback Successful: ${rollbackLog.join(', ')})`
        } else {
          rollbackNotice = ` (Rollback Partial/Failed: ${rollbackLog.join('; ')} — Module ID ${createdModuleId} requires manual cleanup)`
        }
      }

      setFormError(`Simulation creation failed: ${errorMessage}`)
      setRollbackStatus(rollbackNotice)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create Interactive Phishing Simulation">
      <form onSubmit={handleSubmit(onSubmitSimulation)} className="space-y-5">
        <Stepper steps={STEP_TITLES} currentStep={currentStep} />

        {formError && (
          <div className="p-3 bg-rose/10 text-rose border border-rose/20 rounded-xl text-xs font-semibold space-y-1">
            <p className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {formError}
            </p>
            {rollbackStatus && (
              <p className="text-[11px] text-ink/70 pl-5 font-mono">{rollbackStatus}</p>
            )}
          </div>
        )}

        {/* Step 1: Scenario Details */}
        {currentStep === 0 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-ink/70 mb-1">
                Simulation Title *
              </label>
              <input
                type="text"
                {...register('title')}
                placeholder="e.g. Urgent Password Reset Email Attack"
                className="w-full p-2.5 border border-black/10 rounded-xl text-xs"
              />
              {errors.title && (
                <p className="text-rose text-[11px] font-semibold mt-1">{errors.title.message}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-ink/70 mb-1">
                  Difficulty Level
                </label>
                <select
                  {...register('difficulty')}
                  className="w-full p-2.5 border border-black/10 rounded-xl text-xs bg-white"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                {errors.difficulty && (
                  <p className="text-rose text-[11px] font-semibold mt-1">{errors.difficulty.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-ink/70 mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  {...register('description')}
                  placeholder="Internal summary..."
                  className="w-full p-2.5 border border-black/10 rounded-xl text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-ink/70 mb-1">
                Fake Email / Message Content (HTML) *
              </label>
              <textarea
                {...register('scenarioHtml')}
                placeholder="<p>Dear Employee,</p><p>Your password expires in 2 hours...</p>"
                className="w-full p-2.5 border border-black/10 rounded-xl text-xs h-36 font-mono"
              />
              {errors.scenarioHtml && (
                <p className="text-rose text-[11px] font-semibold mt-1">{errors.scenarioHtml.message}</p>
              )}
              <p className="text-[11px] text-ink/50 mt-1">
                Sanitized automatically via DOMPurify before saving.
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Decision Question */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-ink/70 mb-1">
                Incident Response Decision Question *
              </label>
              <textarea
                {...register('questionText')}
                placeholder="e.g. You just received the urgent email above. What is the safest action to take?"
                className="w-full p-2.5 border border-black/10 rounded-xl text-xs h-28"
              />
              {errors.questionText && (
                <p className="text-rose text-[11px] font-semibold mt-1">{errors.questionText.message}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Answer Choices & Correct Action */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <p className="text-xs text-ink/70 font-medium">
              Enter 3-4 possible actions an employee could take, and select the radio button for the <strong className="text-sage font-bold">single correct/safe action</strong>.
            </p>

            {errors.answers && (
              <p className="text-rose text-xs font-semibold">{errors.answers.message}</p>
            )}

            <div className="space-y-3">
              {(watchedAnswers || []).map((ans, idx) => (
                <div key={idx} className="flex items-center gap-3 p-2.5 bg-black/[0.02] border border-black/10 rounded-xl">
                  <input
                    type="radio"
                    name="correctAction"
                    checked={!!ans.isCorrect}
                    onChange={() => handleCorrectSelect(idx)}
                    className="w-4 h-4 accent-sage cursor-pointer"
                  />
                  <input
                    type="text"
                    value={ans.text || ''}
                    onChange={(e) => handleAnswerChange(idx, e.target.value)}
                    placeholder={`Action Option ${idx + 1}${idx < 2 ? ' *' : ' (optional)'}`}
                    className="flex-1 p-2 border border-black/10 rounded-lg text-xs bg-white"
                  />
                  {ans.isCorrect && (
                    <span className="px-2 py-0.5 bg-sage/10 text-sage text-[10px] font-bold rounded-md flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" /> Safe Action
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex justify-between items-center pt-3 border-t border-black/10">
          <button
            type="button"
            onClick={currentStep === 0 ? handleClose : handleBack}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-bold text-ink/60 hover:text-ink flex items-center gap-1"
          >
            {currentStep > 0 && <ArrowLeft className="w-3.5 h-3.5" />}
            {currentStep === 0 ? 'Cancel' : 'Back'}
          </button>

          {currentStep < 2 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1"
            >
              Next Step <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary px-5 py-2 text-xs font-bold bg-sage hover:bg-sage/90 text-white flex items-center gap-1.5"
            >
              {isSubmitting ? 'Creating Simulation...' : 'Create Simulation Module'}
            </button>
          )}
        </div>
      </form>
    </Modal>
  )
}
