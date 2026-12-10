export default function LoadingSpinner({ message = 'Loading…', size = 'md' }) {
  return (
    <div className={`loading-state loading-state--${size}`}>
      <div className="spinner" />
      {message && <p className="loading-state__message">{message}</p>}
    </div>
  )
}
