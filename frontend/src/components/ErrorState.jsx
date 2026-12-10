import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function ErrorState({
  title = 'Failed to load data',
  message = 'An error occurred while communicating with the server.',
  onRetry,
  className = '',
}) {
  return (
    <div className={`p-8 text-center bg-white border border-rose/20 rounded-2xl max-w-md mx-auto my-6 shadow-xs ${className}`}>
      <div className="w-12 h-12 rounded-full bg-rose/10 text-rose flex items-center justify-center mx-auto mb-3">
        <AlertTriangle size={24} />
      </div>
      <h3 className="font-display font-bold text-lg text-ink mb-1">{title}</h3>
      <p className="text-xs text-ink/60 font-normal leading-relaxed mb-5">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ink text-white font-bold text-xs hover:bg-black/90 transition-colors focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
        >
          <RefreshCw size={14} />
          <span>Try Again</span>
        </button>
      )}
    </div>
  )
}
