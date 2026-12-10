/**
 * Helper function to parse FastAPI API errors into form field errors or generic banner messages.
 * 
 * @param {any} error - Error object from axios or custom network error shape
 * @param {Function} [setError] - react-hook-form setError function
 * @returns {string|null} - Form-level error banner message, or null if field errors were assigned
 */
export function parseApiError(error, setError) {
  if (!error) {
    return 'An unknown error occurred. Please try again.'
  }

  // Network / server unreachable error shape from client interceptor
  if (error.isNetworkError) {
    return error.message || "Can't reach the server. Please check your network connection."
  }

  const response = error.response

  if (!response) {
    return error.message || 'Server is unreachable. Please try again.'
  }

  // 429 Rate Limit Exceeded
  if (response.status === 429) {
    return 'Too many attempts, please try again in a moment.'
  }

  // 422 Unprocessable Entity (FastAPI validation errors)
  if (response.status === 422 && Array.isArray(response.data?.detail)) {
    let handledFieldErrors = false

    response.data.detail.forEach((err) => {
      if (Array.isArray(err.loc) && err.loc.length > 0) {
        // Typically ['body', 'email'] -> 'email'
        const fieldName = err.loc[err.loc.length - 1]
        if (setError && fieldName && fieldName !== 'body') {
          setError(fieldName, {
            type: 'server',
            message: err.msg || 'Invalid value',
          })
          handledFieldErrors = true
        }
      }
    })

    if (handledFieldErrors) {
      return null
    }

    return 'Please check the highlighted fields and try again.'
  }

  // Handle standard detail string (e.g. 401 Invalid credentials, 400 Email already registered)
  if (typeof response.data?.detail === 'string') {
    return response.data.detail
  }

  // 500 or fallback
  if (response.status >= 500) {
    return 'A server error occurred. Please try again later.'
  }

  return 'An unexpected error occurred. Please try again.'
}
