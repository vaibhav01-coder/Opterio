import axios from 'axios'
import { useAuthStore } from '../store/authStore'

let refreshPromise = null

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000',
  timeout: 15000,
})

apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // 1. Network / Server Unreachable / Timeout Error Shape
    if (!error.response) {
      if (axios.isCancel(error) || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        return Promise.reject(error)
      }
      const isTimeout = error.code === 'ECONNABORTED' || error.message?.includes('timeout')
      return Promise.reject({
        isNetworkError: true,
        isTimeout,
        message: isTimeout
          ? "Request timed out. Can't reach the server."
          : "Can't reach the server. Please check your network connection.",
        originalError: error,
      })
    }

    const originalRequest = error.config

    // Avoid infinite refresh loops on /auth/refresh itself
    if (originalRequest.url?.includes('/auth/refresh')) {
      return Promise.reject(error)
    }

    // 2. Refresh-lock handling on 401 Unauthorized
    if (error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      const { refresh_token, lastPortal, logout, setAuth } = useAuthStore.getState()

      if (!refresh_token) {
        logout()
        const redirectPath = (lastPortal === 'admin' || lastPortal === '/admin/login') ? '/admin/login' : '/app/login'
        if (window.location.pathname !== redirectPath) {
          window.location.href = redirectPath
        }
        return Promise.reject(error)
      }

      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/auth/refresh`, {
            refresh_token,
          })
          .then((res) => {
            const currentToken = useAuthStore.getState().token
            // RACE GUARD: Check if user logged out while refresh was in-flight
            if (!currentToken) {
              return null
            }

            const { access_token, refresh_token: newRefreshToken } = res.data
            setAuth({
              access_token,
              refresh_token: newRefreshToken,
            })
            return access_token
          })
          .catch((refreshErr) => {
            logout()
            const redirectPath = (lastPortal === 'admin' || lastPortal === '/admin/login') ? '/admin/login' : '/app/login'
            if (window.location.pathname !== redirectPath) {
              window.location.href = redirectPath
            }
            throw refreshErr
          })
          .finally(() => {
            refreshPromise = null
          })
      }

      try {
        const newAccessToken = await refreshPromise
        if (!newAccessToken) {
          return Promise.reject(error)
        }
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return apiClient(originalRequest)
      } catch (refreshErr) {
        return Promise.reject(refreshErr)
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
