export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="error-message">
      <div className="error-message__icon">⚠</div>
      <div className="error-message__body">
        <strong>Something went wrong</strong>
        <p>{message || 'An unexpected error occurred. Please try again.'}</p>
      </div>
      {onRetry && (
        <button type="button" className="error-message__retry" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  )
}
