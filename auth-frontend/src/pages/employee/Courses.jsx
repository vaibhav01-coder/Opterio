import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BookOpen, CheckCircle2, ArrowRight } from 'lucide-react'
import apiClient from '../../api/client'
import Skeleton from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import ErrorState from '../../components/ErrorState'

// ─── SVG Progress Ring Component ──────────────────────────────────────────────
function ProgressRing({ percent, size = 52, strokeWidth = 5 }) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percent / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-black/10"
          fill="transparent"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className={percent >= 100 ? 'text-sage' : 'text-coral'}
          fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[11px] font-black text-ink">
        {Math.round(percent)}%
      </span>
    </div>
  )
}

export default function Courses() {
  const [courses, setCourses] = useState([])
  const [progressMap, setProgressMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchCourses = async (signal) => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiClient.get('/api/courses/', { signal })
      const courseList = res.data?.data || []
      setCourses(courseList)

      // Fetch progress per course
      const progResults = await Promise.allSettled(
        courseList.map((c) => apiClient.get(`/api/progress/course/${c.id}`, { signal }))
      )

      const map = {}
      progResults.forEach((r, idx) => {
        if (r.status === 'fulfilled') {
          const cId = courseList[idx].id
          map[cId] = Math.min(100, r.value.data?.data?.overall_completion_percent || 0)
        }
      })
      setProgressMap(map)
      setLoading(false)
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return
      console.error('Failed to fetch courses:', err)
      setError(err.response?.data?.detail || err.message || 'Failed to load courses')
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchCourses(controller.signal)
    return () => controller.abort()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton shape="card" className="h-20" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Skeleton shape="card" className="h-56" />
          <Skeleton shape="card" className="h-56" />
          <Skeleton shape="card" className="h-56" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to Load Courses"
        message={error}
        onRetry={() => fetchCourses()}
      />
    )
  }

  if (courses.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No Courses Assigned"
        message="Your organization has not assigned any training courses yet. Please check back later."
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-ink">My Courses</h2>
          <p className="text-xs text-ink/70 mt-1">
            Access assigned cybersecurity training modules and monitor your completion status.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course, index) => {
          const completionPct = Math.round(progressMap[course.id] || 0)
          const isComplete = completionPct >= 100

          return (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 bg-peach/40 text-ink text-[11px] font-bold rounded-full border border-coral/30">
                    Course {index + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    {isComplete && (
                      <span className="flex items-center gap-1 text-xs font-bold text-sage">
                        <CheckCircle2 className="w-4 h-4" /> Completed
                      </span>
                    )}
                    <ProgressRing percent={completionPct} size={46} strokeWidth={4} />
                  </div>
                </div>

                <h3 className="font-bold text-lg text-ink mb-2">{course.title}</h3>
                <p className="text-xs text-ink/70 line-clamp-3 mb-4">
                  {course.description || 'Interactive security awareness training module.'}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-black/5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink/60">Progress</span>
                  <span className="font-bold text-ink">{completionPct}%</span>
                </div>

                {/* Animated linear progress bar */}
                <div className="w-full h-2 bg-black/5 rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${isComplete ? 'bg-sage' : 'bg-coral'}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${completionPct}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  />
                </div>

                <Link
                  to={`/employee/courses/${course.id}`}
                  className="w-full btn-primary px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 mt-2"
                >
                  {isComplete ? 'Review Course' : 'Start / Continue'} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
