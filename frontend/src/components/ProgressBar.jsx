export default function ProgressBar({ percent = 0, label }) {
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <div className="progress-bar-wrapper">
      {label && <span className="progress-bar-label">{label}</span>}
      <div className="progress-bar">
        <div
          className="progress-bar__fill"
          style={{ width: `${clamped}%` }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      <span className="progress-bar-pct">{Math.round(clamped)}%</span>
    </div>
  )
}
