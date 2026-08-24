import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Trash2, Edit, ChevronDown, ChevronRight, ArrowUp, ArrowDown, BookOpen, AlertTriangle } from 'lucide-react'
import DOMPurify from 'dompurify'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import apiClient from '../../api/client'
import { parseApiError } from '../../utils/parseApiError'
import Modal from '../../components/Modal'
import Skeleton from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'
import CreateSimulationModal from '../../components/CreateSimulationModal'

const courseSchema = z.object({
  title: z.string().min(1, 'Course title is required'),
  description: z.string().optional(),
  is_published: z.boolean().default(true),
})

const moduleSchema = z.object({
  title: z.string().min(1, 'Module title is required'),
  description: z.string().optional(),
  difficulty: z.string().default('beginner'),
  module_type: z.string().default('training'),
})

const lessonSchema = z.object({
  title: z.string().min(1, 'Lesson title is required'),
  lesson_type: z.string().default('text'),
})

const contentBlockSchema = z.object({
  block_type: z.string().default('text'),
  content: z.string().min(1, 'Content is required'),
})

export default function AdminCourses({ readOnly = false, targetOrgId = null }) {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Modal & Delete State
  const [showCreateCourseModal, setShowCreateCourseModal] = useState(false)
  const [showCreateSimModal, setShowCreateSimModal] = useState(false)

  // Confirm Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState(null) // { type: 'course'|'module'|'lesson', id, parentId? }
  const [deleting, setDeleting] = useState(false)

  // Expanded editor state
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [courseModules, setCourseModules] = useState([])
  const [openModuleIds, setOpenModuleIds] = useState(new Set())

  // Lesson & Content Block form state
  const [addingLessonForModId, setAddingLessonForModId] = useState(null)
  const [addingBlockForLessonId, setAddingBlockForLessonId] = useState(null)

  const fetchCourses = async (signal) => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiClient.get('/api/courses/', { signal })
      const all = res.data?.data || []
      setCourses(targetOrgId ? all.filter((c) => Number(c.org_id) === Number(targetOrgId)) : all)
      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      console.error('Failed to load courses:', err)
      setError(err.response?.data?.detail || err.message || 'Failed to load course authoring list')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchCourses(controller.signal)
    return () => controller.abort()
  }, [targetOrgId])

  const loadCourseDetail = async (courseId) => {
    try {
      const res = await apiClient.get(`/api/courses/${courseId}`)
      setSelectedCourse(res.data?.data)
      setCourseModules(res.data?.data?.modules || [])
      if (res.data?.data?.modules?.length > 0) {
        setOpenModuleIds(new Set([res.data.data.modules[0].id]))
      }
    } catch (err) {
      console.error('Failed to load course details:', err)
    }
  }

  // PESSIMISTIC CREATE MODULE
  const handleCreateModule = async (e) => {
    e.preventDefault()
    if (readOnly || !selectedCourse || !newModTitle.trim()) return
    setSubmittingModule(true)
    try {
      const res = await apiClient.post(`/api/courses/${selectedCourse.id}/modules`, {
        title: newModTitle.trim(),
        order_index: courseModules.length,
      })
      setCourseModules((prev) => [...prev, res.data?.data])
      setNewModTitle('')
    } catch (err) {
      console.error('Failed to create module:', err)
    } finally {
      setSubmittingModule(false)
    }
  }

  // PESSIMISTIC CREATE LESSON
  const handleCreateLesson = async (modId, e) => {
    e.preventDefault()
    if (readOnly || !newLessonTitle.trim()) return
    setSubmittingLesson(true)
    try {
      const res = await apiClient.post(`/api/courses/modules/${modId}/lessons`, {
        title: newLessonTitle.trim(),
        lesson_type: newLessonType,
        order_index: 0,
      })
      setCourseModules((prev) =>
        prev.map((m) =>
          m.id === modId ? { ...m, lessons: [...(m.lessons || []), res.data?.data] } : m
        )
      )
      setAddingLessonForModId(null)
      setNewLessonTitle('')
    } catch (err) {
      console.error('Failed to create lesson:', err)
    } finally {
      setSubmittingLesson(false)
    }
  }

  // CONFIRM-BEFORE-DELETE EXECUTION
  const handleConfirmDelete = async () => {
    if (readOnly || !deleteTarget) return
    setDeleting(true)
    try {
      if (deleteTarget.type === 'course') {
        await apiClient.delete(`/api/courses/${deleteTarget.id}`)
        setCourses((prev) => prev.filter((c) => c.id !== deleteTarget.id))
        if (selectedCourse?.id === deleteTarget.id) setSelectedCourse(null)
      } else if (deleteTarget.type === 'module') {
        await apiClient.delete(`/api/modules/${deleteTarget.id}`)
        setCourseModules((prev) => prev.filter((m) => m.id !== deleteTarget.id))
      } else if (deleteTarget.type === 'lesson') {
        await apiClient.delete(`/api/lessons/${deleteTarget.id}`)
        setCourseModules((prev) =>
          prev.map((m) =>
            m.id === deleteTarget.parentId
              ? { ...m, lessons: m.lessons.filter((l) => l.id !== deleteTarget.id) }
              : m
          )
        )
      }
      setDeleteTarget(null)
    } catch (err) {
      console.error('Failed to delete target:', err)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton shape="card" className="h-20" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton shape="card" className="h-48" />
          <Skeleton shape="card" className="h-48" />
          <Skeleton shape="card" className="h-48" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Course Authoring Error"
        message={error}
        onRetry={() => fetchCourses()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-ink">
            {readOnly ? 'Course Directory (Read Only)' : 'Course Authoring'}
          </h2>
          <p className="text-xs text-ink/70 mt-1">
            {readOnly
              ? 'View training courses, modules, and lessons for this organization.'
              : 'Create, edit, and organize training courses, modules, and lessons for your organization.'}
          </p>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={() => setShowCreateCourseModal(true)}
            className="btn-primary px-4 py-2.5 text-xs font-bold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Create New Course
          </button>
        )}
      </div>

      {/* Main Course Grid & Selected Course Editor */}
      {selectedCourse ? (
        <div className="space-y-6">
          <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm flex items-center justify-between">
            <div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="text-xs font-bold text-sage hover:underline mb-2 block"
              >
                ← Back to All Courses
              </button>
              <h3 className="font-display font-bold text-xl text-ink">
                {readOnly ? 'Viewing:' : 'Editing:'} {selectedCourse.title}
              </h3>
              {/* Sanitized HTML Rendering */}
              <p
                className="text-xs text-ink/70 mt-1"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(selectedCourse.description || 'No description provided.'),
                }}
              />
            </div>
            {!readOnly && (
              <button
                type="button"
                onClick={() => setDeleteTarget({ type: 'course', id: selectedCourse.id })}
                className="px-3 py-2 bg-rose/10 text-rose border border-rose/30 rounded-xl font-bold text-xs flex items-center gap-1.5 hover:bg-rose/20"
              >
                <Trash2 className="w-4 h-4" /> Delete Course
              </button>
            )}
          </div>

          {/* Module Editor Accordion */}
          <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-ink">Modules & Lessons ({courseModules.length})</h4>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setShowCreateSimModal(true)}
                  className="px-3.5 py-2 bg-sage/10 text-sage border border-sage/30 rounded-xl font-bold text-xs flex items-center gap-1.5 hover:bg-sage/20 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Simulation Module
                </button>
              )}
            </div>

            {courseModules.map((mod, mIdx) => {
              const isOpen = openModuleIds.has(mod.id)
              return (
                <div key={mod.id} className="border border-black/10 rounded-xl overflow-hidden">
                  <div className="p-4 bg-black/[0.02] flex items-center justify-between font-bold text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenModuleIds((prev) => {
                          const next = new Set(prev)
                          if (next.has(mod.id)) next.delete(mod.id)
                          else next.add(mod.id)
                          return next
                        })
                      }}
                      className="flex items-center gap-2 text-ink hover:text-sage"
                    >
                      {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      Module {mIdx + 1}: {mod.title}
                    </button>
                    {!readOnly && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingLessonForModId(mod.id)}
                          className="text-xs font-bold text-sage hover:underline"
                        >
                          + Add Lesson
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'module', id: mod.id })}
                          className="text-rose hover:opacity-80"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isOpen && (
                    <div className="p-4 divide-y divide-black/5 bg-white">
                      {!readOnly && addingLessonForModId === mod.id && (
                        <AddLessonForm
                          moduleId={mod.id}
                          orderIndex={(mod.lessons || []).length}
                          onCancel={() => setAddingLessonForModId(null)}
                          onCreated={(newLes) => {
                            setCourseModules((prev) =>
                              prev.map((m) =>
                                m.id === mod.id ? { ...m, lessons: [...(m.lessons || []), newLes] } : m
                              )
                            )
                            setAddingLessonForModId(null)
                          }}
                        />
                      )}

                      {(mod.lessons || []).map((les) => (
                        <div key={les.id} className="py-2.5 space-y-2 border-b border-black/5 last:border-0">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-ink">{les.title} ({les.lesson_type})</span>
                            {!readOnly && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setAddingBlockForLessonId(addingBlockForLessonId === les.id ? null : les.id)}
                                  className="text-[11px] font-bold text-coral hover:underline"
                                >
                                  {addingBlockForLessonId === les.id ? 'Cancel' : '+ Block'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget({ type: 'lesson', id: les.id, parentId: mod.id })}
                                  className="text-rose hover:opacity-80"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                          {!readOnly && addingBlockForLessonId === les.id && (
                            <AddContentBlockForm
                              lessonId={les.id}
                              orderIndex={(les.content_blocks || []).length}
                              onCancel={() => setAddingBlockForLessonId(null)}
                              onCreated={(newBlock) => {
                                setCourseModules((prev) =>
                                  prev.map((m) =>
                                    m.id === mod.id
                                      ? {
                                          ...m,
                                          lessons: (m.lessons || []).map((l) =>
                                            l.id === les.id
                                              ? { ...l, content_blocks: [...(l.content_blocks || []), newBlock] }
                                              : l
                                          ),
                                        }
                                      : m
                                  )
                                )
                                setAddingBlockForLessonId(null)
                              }}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Add Module Form */}
            {!readOnly && (
              <AddModuleForm
                courseId={selectedCourse.id}
                orderIndex={courseModules.length}
                onCreated={(newMod) => {
                  setCourseModules((prev) => [...prev, newMod])
                  setOpenModuleIds((prev) => new Set([...prev, newMod.id]))
                }}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.length === 0 ? (
            <div className="col-span-full">
              <EmptyState
                icon={BookOpen}
                title="No Courses Found"
                message={
                  readOnly
                    ? 'No training courses exist for this organization.'
                    : "Click 'Create New Course' to build your organization's first security training module."
                }
              />
            </div>
          ) : (
            courses.map((course) => (
              <div
                key={course.id}
                className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-bold text-lg text-ink mb-2">{course.title}</h3>
                  <p
                    className="text-xs text-ink/70 line-clamp-3 mb-4"
                    dangerouslySetInnerHTML={{
                      __html: DOMPurify.sanitize(course.description || 'No description.'),
                    }}
                  />
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-black/5">
                  <button
                    type="button"
                    onClick={() => loadCourseDetail(course.id)}
                    className="btn-primary px-3 py-2 text-xs font-bold"
                  >
                    {readOnly ? 'View Modules' : 'Edit Course & Modules'}
                  </button>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'course', id: course.id })}
                      className="p-2 text-rose hover:bg-rose/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* CREATE COURSE MODAL */}
      <CreateCourseModal
        isOpen={showCreateCourseModal}
        onClose={() => setShowCreateCourseModal(false)}
        onCreated={(newCourse) => setCourses((prev) => [...prev, newCourse])}
        orderIndex={courses.length}
      />

      {/* CREATE SIMULATION MODAL */}
      {selectedCourse && (
        <CreateSimulationModal
          isOpen={showCreateSimModal}
          onClose={() => setShowCreateSimModal(false)}
          courseId={selectedCourse.id}
          orderIndex={courseModules.length}
          onCreated={(newSimModule) => {
            setCourseModules((prev) => [...prev, newSimModule])
            setOpenModuleIds((prev) => new Set([...prev, newSimModule.id]))
          }}
        />
      )}

      {/* CONFIRM-BEFORE-DELETE MODAL */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Deletion"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-rose">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <p className="text-xs font-bold text-ink">
              Are you sure you want to delete this {deleteTarget?.type}? This action cannot be undone.
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 text-xs font-bold text-ink/60 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="px-4 py-2 bg-rose text-white rounded-xl font-bold text-xs hover:bg-rose/90 disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function CreateCourseModal({ isOpen, onClose, onCreated, orderIndex }) {
  const [formError, setFormError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      title: '',
      description: '',
      is_published: true,
    },
  })

  const onSubmit = async (data) => {
    setFormError('')
    try {
      const res = await apiClient.post('/api/courses/', {
        title: data.title.trim(),
        description: data.description?.trim() || null,
        is_published: data.is_published,
        order_index: orderIndex,
      })
      const createdCourse = res.data?.data
      if (createdCourse) {
        onCreated(createdCourse)
        reset()
        onClose()
      }
    } catch (err) {
      const apiErr = parseApiError(err, setError)
      if (apiErr) setFormError(apiErr)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Course">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {formError && (
          <div className="p-3 bg-rose/10 text-rose border border-rose/20 rounded-xl text-xs font-semibold">
            {formError}
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-ink/70 mb-1">Course Title *</label>
          <input
            type="text"
            {...register('title')}
            placeholder="e.g. Phishing Defense 101"
            className="w-full p-2.5 border border-black/10 rounded-xl text-xs"
          />
          {errors.title && (
            <p className="text-rose text-[11px] font-semibold mt-1">{errors.title.message}</p>
          )}
        </div>
        <div>
          <label className="block text-xs font-bold text-ink/70 mb-1">Description</label>
          <textarea
            {...register('description')}
            placeholder="Overview of course objectives..."
            className="w-full p-2.5 border border-black/10 rounded-xl text-xs h-24"
          />
          {errors.description && (
            <p className="text-rose text-[11px] font-semibold mt-1">{errors.description.message}</p>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-ink/60 hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary px-4 py-2 text-xs font-bold"
          >
            {isSubmitting ? 'Creating...' : 'Create Course'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function AddModuleForm({ courseId, orderIndex, onCreated }) {
  const [formError, setFormError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(moduleSchema),
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'beginner',
    },
  })

  const onSubmit = async (data) => {
    setFormError('')
    try {
      const res = await apiClient.post('/api/modules/', {
        course_id: courseId,
        title: data.title.trim(),
        description: data.description?.trim() || null,
        difficulty: data.difficulty,
        order_index: orderIndex,
        is_published: true,
        is_active: true,
      })
      const createdModule = res.data?.data
      if (createdModule) {
        onCreated({ ...createdModule, lessons: [] })
        reset()
      }
    } catch (err) {
      const apiErr = parseApiError(err, setError)
      if (apiErr) setFormError(apiErr)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-2 pt-2">
      {formError && (
        <div className="p-2 bg-rose/10 text-rose border border-rose/20 rounded-lg text-xs font-semibold">
          {formError}
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex-1">
          <input
            type="text"
            placeholder="New Module Title..."
            {...register('title')}
            className="w-full p-2.5 border border-black/10 rounded-xl text-xs"
          />
          {errors.title && (
            <p className="text-rose text-[11px] font-semibold mt-1">{errors.title.message}</p>
          )}
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary px-4 py-2.5 text-xs font-bold"
        >
          {isSubmitting ? 'Adding...' : '+ Add Module'}
        </button>
      </div>
    </form>
  )
}

function AddLessonForm({ moduleId, orderIndex, onCreated, onCancel }) {
  const [formError, setFormError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(lessonSchema),
    defaultValues: { title: '', lesson_type: 'text' },
  })

  const onSubmit = async (data) => {
    setFormError('')
    try {
      const res = await apiClient.post('/api/lessons/', {
        module_id: moduleId,
        title: data.title.trim(),
        lesson_type: data.lesson_type,
        order_index: orderIndex,
        is_published: true,
      })
      const createdLesson = res.data?.data
      if (createdLesson) {
        onCreated(createdLesson)
        reset()
      }
    } catch (err) {
      const apiErr = parseApiError(err, setError)
      if (apiErr) setFormError(apiErr)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="pb-4 mb-4 space-y-2">
      {formError && (
        <div className="p-2 bg-rose/10 text-rose border border-rose/20 rounded-lg text-xs font-semibold">
          {formError}
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Lesson Title"
            {...register('title')}
            className="w-full p-2 border border-black/10 rounded-lg text-xs"
          />
          {errors.title && (
            <p className="text-rose text-[11px] font-semibold mt-1">{errors.title.message}</p>
          )}
        </div>
        <select
          {...register('lesson_type')}
          className="p-2 border border-black/10 rounded-lg text-xs"
        >
          <option value="text">Text</option>
          <option value="video">Video</option>
          <option value="quiz">Quiz</option>
        </select>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary px-3 py-1.5 text-xs font-bold"
        >
          {isSubmitting ? 'Saving...' : 'Add'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-xs font-bold text-ink/60 hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function AddContentBlockForm({ lessonId, orderIndex, onCreated, onCancel }) {
  const [formError, setFormError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contentBlockSchema),
    defaultValues: { block_type: 'text', content: '' },
  })

  const onSubmit = async (data) => {
    setFormError('')
    const cleanContent = data.block_type === 'text' ? DOMPurify.sanitize(data.content.trim()) : data.content.trim()
    try {
      const res = await apiClient.post(`/api/lessons/${lessonId}/content-blocks/`, {
        lesson_id: lessonId,
        block_type: data.block_type,
        content: cleanContent,
        order_index: orderIndex,
      })
      const createdBlock = res.data?.data
      if (createdBlock) {
        onCreated(createdBlock)
        reset()
      }
    } catch (err) {
      const apiErr = parseApiError(err, setError)
      if (apiErr) setFormError(apiErr)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-3 bg-black/5 rounded-xl space-y-2 mt-2">
      {formError && (
        <div className="p-2 bg-rose/10 text-rose border border-rose/20 rounded-lg text-xs font-semibold">
          {formError}
        </div>
      )}
      <div className="flex gap-2">
        <select {...register('block_type')} className="p-2 border border-black/10 rounded-lg text-xs bg-white">
          <option value="text">Text / HTML</option>
          <option value="video">Video URL</option>
          <option value="image">Image URL</option>
          <option value="callout">Callout</option>
        </select>
        <input
          type="text"
          placeholder="Block Content / URL..."
          {...register('content')}
          className="flex-1 p-2 border border-black/10 rounded-lg text-xs bg-white"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary px-3 py-1.5 text-xs font-bold"
        >
          {isSubmitting ? 'Adding...' : '+ Block'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-2 py-1.5 text-xs font-bold text-ink/60 hover:text-ink"
        >
          Cancel
        </button>
      </div>
      {errors.content && (
        <p className="text-rose text-[11px] font-semibold">{errors.content.message}</p>
      )}
    </form>
  )
}
