import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContextValue'
import { apiClient, setApiSuspendedHandler, setApiUnauthorizedHandler } from '@/lib/apiClient'

const AUTH_STORAGE_KEY = 'innovent_auth'
const SUSPENSION_STORAGE_KEY = 'innovent_suspension'

function readAuthFromStorage() {
  try {
    const localRaw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (localRaw) {
      const parsed = JSON.parse(localRaw)
      return {
        token: parsed?.token ?? null,
        user: parsed?.user ?? null,
        remember: true,
      }
    }

    const sessionRaw = sessionStorage.getItem(AUTH_STORAGE_KEY)
    if (!sessionRaw) return { token: null, user: null, remember: true }

    const parsed = JSON.parse(sessionRaw)
    return {
      token: parsed?.token ?? null,
      user: parsed?.user ?? null,
      remember: false,
    }
  } catch {
    return { token: null, user: null, remember: true }
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readAuthFromStorage)
  const [suspension, setSuspension] = useState(() => {
    try {
      const raw = sessionStorage.getItem(SUSPENSION_STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return parsed && parsed.isSuspended ? parsed : null
    } catch {
      return null
    }
  })
  const [isAuthChecking, setIsAuthChecking] = useState(true)

  const clearSuspension = useCallback(() => {
    setSuspension(null)
    sessionStorage.removeItem(SUSPENSION_STORAGE_KEY)
  }, [])

  const setSuspendedState = useCallback((payload = {}) => {
    const next = {
      isSuspended: true,
      message: payload?.message || 'Your account is suspended',
      reason: payload?.suspension?.reason || payload?.reason || '',
      suspendedAt: payload?.suspension?.suspendedAt || payload?.suspendedAt || null,
    }
    setSuspension(next)
    sessionStorage.setItem(SUSPENSION_STORAGE_KEY, JSON.stringify(next))
  }, [])

  const setSession = useCallback(({ token, user, remember = true }) => {
    const nextAuth = { token, user, remember }
    setAuth(nextAuth)
    clearSuspension()
    if (remember) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth))
      sessionStorage.removeItem(AUTH_STORAGE_KEY)
    } else {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth))
      localStorage.removeItem(AUTH_STORAGE_KEY)
    }
  }, [clearSuspension])

  const clearAuthState = useCallback(() => {
    setAuth({ token: null, user: null, remember: true })
    localStorage.removeItem(AUTH_STORAGE_KEY)
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
  }, [])

  const logout = useCallback(() => {
    clearAuthState()
    // Stateless JWT: client clears session; backend ack keeps contract explicit.
    apiClient.post('/api/auth/logout', {}, { auth: false }).catch(() => {})
  }, [clearAuthState])

  useEffect(() => {
    const validateSession = async () => {
      if (!auth.token && !auth.user) {
        setIsAuthChecking(false)
        return
      }

      try {
        const { response, data } = await apiClient.get('/api/auth/me', { auth: true })

        if (!response.ok) {
          if (response.status === 403 && data?.code === 'SUSPENDED_ACCOUNT') {
            setSuspendedState(data)
          }
          clearAuthState()
        } else {
          if (data?.success && data?.user) {
            setSession({ token: auth.token || null, user: data.user, remember: auth.remember })
          } else {
            clearAuthState()
          }
        }
      } catch {
        // Keep persisted session when network fails; user can retry requests.
      } finally {
        setIsAuthChecking(false)
      }
    }

    validateSession()
  }, [auth.token, auth.remember, clearAuthState, setSession, setSuspendedState])

  useEffect(() => {
    setApiUnauthorizedHandler(clearAuthState)
    setApiSuspendedHandler((data) => {
      setSuspendedState(data)
      clearAuthState()
    })
    return () => {
      setApiUnauthorizedHandler(null)
      setApiSuspendedHandler(null)
    }
  }, [clearAuthState, setSuspendedState])

  const value = useMemo(
    () => ({
      token: auth.token,
      user: auth.user,
      isAuthenticated: Boolean(auth.token || auth.user),
      isAuthChecking,
      suspension,
      setSuspendedState,
      clearSuspension,
      setSession,
      logout,
    }),
    [auth, isAuthChecking, suspension, setSuspendedState, clearSuspension, setSession, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
