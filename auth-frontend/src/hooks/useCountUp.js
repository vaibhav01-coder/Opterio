import { useState, useEffect } from 'react'

/**
 * Reusable hook to smoothly count up a number from 0 to target value.
 * 
 * @param {number|string} target - The final number to count to
 * @param {number} [duration=1800] - Duration of the count up animation in ms
 * @param {boolean} [startNow=true] - Whether to start the count up immediately
 * @returns {number} The current animated number value
 */
export function useCountUp(target, duration = 1800, startNow = true) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!startNow) return

    let startTimestamp = null
    const numericTarget = typeof target === 'number' ? target : parseFloat(target) || 0

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp
      const progress = Math.min((timestamp - startTimestamp) / duration, 1)
      setCount(Math.floor(progress * numericTarget))

      if (progress < 1) {
        window.requestAnimationFrame(step)
      } else {
        setCount(numericTarget)
      }
    }

    window.requestAnimationFrame(step)
  }, [target, duration, startNow])

  return count
}
