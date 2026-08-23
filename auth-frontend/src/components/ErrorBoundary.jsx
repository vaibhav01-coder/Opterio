import React from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

class ErrorBoundaryInner extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: null })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white border border-black/10 rounded-2xl p-8 shadow-sm">
            <div className="w-14 h-14 bg-rose/10 text-rose rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={28} />
            </div>
            <h2 className="font-display font-bold text-2xl text-ink mb-2">Something went wrong</h2>
            <p className="text-ink/70 text-sm mb-4">
              An unhandled rendering error occurred on this page.
            </p>
            {this.state.error?.message && (
              <div className="mb-6 p-3 bg-rose/10 border border-rose/20 rounded-xl text-xs text-rose font-mono text-left overflow-auto max-h-32">
                {this.state.error.message}
              </div>
            )}
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ink text-white font-semibold text-sm hover:bg-black/90 transition-colors"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default function ErrorBoundary({ resetKey, children }) {
  return <ErrorBoundaryInner resetKey={resetKey}>{children}</ErrorBoundaryInner>
}
