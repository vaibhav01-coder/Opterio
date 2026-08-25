import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import apiClient from '../api/client'

/**
 * REFRESH TOKEN STORAGE DECISION & TRADEOFF DOCUMENTATION:
 * 
 * Storage Choice: localStorage
 * 
 * Rationale:
 * Inspection of the FastAPI backend (/auth/login and /auth/refresh) confirms that tokens
 * are returned in the JSON response body as `{ access_token, refresh_token }` and accepted via 
 * JSON request body `{ refresh_token }` at `/auth/refresh`. The backend does NOT set or manage
 * `httpOnly` cookies for refresh tokens.
 * 
 * Tradeoff:
 * Storing tokens in localStorage exposes them to JavaScript execution context (XSS risk).
 * However, because the backend relies on explicit bearer and body-based token exchange,
 * localStorage persistence is necessary to maintain user sessions across browser reloads.
 */

const getInitialHydratingState = () => {
  if (typeof window === 'undefined') return false
  try {
    const raw = localStorage.getItem('auth-storage')
    if (!raw) return false
    const parsed = JSON.parse(raw)
    return !!(parsed?.state?.token)
  } catch (e) {
    return false
  }
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refresh_token: null,
      isHydrating: getInitialHydratingState(),
      hydrateError: null, // null | 'network' | 'expired'
      lastPortal: 'app', // 'app' | 'admin'

      setAuth: ({ user, access_token, refresh_token, portal }) => set(state => ({
        user: user !== undefined ? user : state.user,
        token: access_token !== undefined ? access_token : state.token,
        refresh_token: refresh_token !== undefined ? refresh_token : state.refresh_token,
        lastPortal: portal || state.lastPortal,
        isHydrating: false,
        hydrateError: null,
      })),

      setLastPortal: (portal) => set({ lastPortal: portal }),

      login: async ({ email, password, portal = 'app' }) => {
        set({ hydrateError: null })
        // 1. POST /auth/login
        const loginRes = await apiClient.post('/auth/login', { email, password })
        const { access_token, refresh_token } = loginRes.data

        set({
          token: access_token,
          refresh_token: refresh_token,
          lastPortal: portal,
        })

        // 2. GET /auth/me
        try {
          const meRes = await apiClient.get('/auth/me')
          const user = meRes.data

          set({
            user,
            isHydrating: false,
            hydrateError: null,
          })

          return user
        } catch (err) {
          get().logout()
          throw err
        }
      },

      mfaLogin: async ({ email, password, totp_code, portal = 'app' }) => {
        set({ hydrateError: null })
        const mfaRes = await apiClient.post('/auth/mfa/login', { email, password, totp_code })
        const { access_token, refresh_token } = mfaRes.data

        set({
          token: access_token,
          refresh_token: refresh_token,
          lastPortal: portal,
        })

        try {
          const meRes = await apiClient.get('/auth/me')
          const user = meRes.data

          set({
            user,
            isHydrating: false,
            hydrateError: null,
          })

          return user
        } catch (err) {
          get().logout()
          throw err
        }
      },

      setTokensAndFetchUser: async ({ access_token, refresh_token, portal = 'app' }) => {
        set({
          token: access_token,
          refresh_token: refresh_token,
          lastPortal: portal,
        })
        try {
          const meRes = await apiClient.get('/auth/me')
          const user = meRes.data

          set({
            user,
            isHydrating: false,
            hydrateError: null,
          })

          return user
        } catch (err) {
          get().logout()
          throw err
        }
      },

      logout: () => set({
        user: null,
        token: null,
        refresh_token: null,
        isHydrating: false,
        hydrateError: null,
        lastPortal: '/app/login',
      }),

      retryHydrate: async () => {
        const { token } = get()
        if (!token) {
          set({ isHydrating: false, hydrateError: null })
          return
        }
        set({ isHydrating: true, hydrateError: null })
        try {
          const res = await apiClient.get('/auth/me')
          set({ user: res.data, isHydrating: false, hydrateError: null })
        } catch (err) {
          if (err?.isNetworkError) {
            set({ isHydrating: false, hydrateError: 'network' })
          } else {
            get().logout()
          }
        }
      },
    }),
    {
      name: 'auth-storage',
      version: 1,
      migrate: (state) => state,
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        lastPortal: state.lastPortal,
        refresh_token: state.refresh_token,
      }),
      onRehydrateStorage: () => (state, error) => {
        // Defer execution to macrotask so useAuthStore is fully initialized before access
        setTimeout(async () => {
          if (typeof useAuthStore === 'undefined' || !useAuthStore) return

          if (error || !state || !state.token) {
            useAuthStore.setState({ isHydrating: false, hydrateError: null })
            return
          }

          try {
            const res = await apiClient.get('/auth/me')
            useAuthStore.setState({ user: res.data, isHydrating: false, hydrateError: null })
          } catch (err) {
            if (err?.isNetworkError) {
              useAuthStore.setState({ isHydrating: false, hydrateError: 'network' })
            } else {
              useAuthStore.getState().logout()
            }
          } finally {
            useAuthStore.setState({ isHydrating: false })
          }
        }, 0)
      },
    }
  )
)
