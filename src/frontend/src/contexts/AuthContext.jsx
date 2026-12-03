import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { refreshSessionWithUser, setAccessToken, AUTH_EXPIRED_EVENT } from '../api'
import { extractAccessToken } from '../api/accessToken'
import { isRetryLaterError, isUnauthorizedError } from '../api/httpStatus'
import Loading from '../components/ui/Loading'

const AuthContext = createContext()

/**
 * Waits before each new try of a restore that failed only for now (rate limited, server error, offline): first
 * behind the loading screen, then in the background while the app shows a guest, long enough to outlast the
 * server's one-minute refresh window.
 */
export const RESTORE_RETRY_DELAYS_MS = [1000, 2000, 4000]
export const BACKGROUND_RESTORE_DELAYS_MS = [15000, 30000, 60000]

const RETRY_LATER = Symbol('retry later')

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/** `{ user }` (user null when the response had none), null when there is no session, or RETRY_LATER. Never rejects. */
async function tryRestore() {
  try {
    const session = await refreshSessionWithUser()
    return { user: session?.user ?? null }
  } catch (error) {
    return isRetryLaterError(error) ? RETRY_LATER : null
  }
}

/** Tries after each delay until the outcome is known; RETRY_LATER when every try failed only for now. */
async function restoreSession(delays, isCancelled) {
  for (const delay of delays) {
    if (delay) await sleep(delay)
    if (isCancelled()) return null
    const outcome = await tryRestore()
    if (outcome !== RETRY_LATER) return outcome
  }
  return RETRY_LATER
}

/**
 * Provides `{ user, loading, login, register, logout, changePassword, fetchMe }`.
 *
 * Children render only after the session was restored from the refresh
 * cookie, so the first requests are already authenticated. The refresh and
 * login responses carry the user, so /auth/me is only asked when one does
 * not (`adoptUser`). `fetchMe` treats only a 401 as "not logged in": any
 * other failure (network blip, 5xx) keeps the current user so a transient
 * error doesn't log anyone out. `logout` always drops the local session,
 * even if the server call failed. `changePassword` ends every other session
 * and switches to the new one the server returns.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setUser(null)
  }, [])

  const fetchMe = useCallback(async () => {
    try {
      const response = await api.get('/auth/me')
      setUser(response.data)
      return response.data
    } catch (err) {
      if (isUnauthorizedError(err)) setUser(null)
      return null
    }
  }, [])

  const adoptUser = useCallback(async (sessionUser) => {
    if (!sessionUser) return fetchMe()
    setUser(sessionUser)
    return sessionUser
  }, [fetchMe])

  const loading = useRestoredSession(adoptUser)
  useAuthExpiredListener(clearSession)

  const adoptSession = useCallback(async (session) => {
    const token = extractAccessToken(session)
    if (token) setAccessToken(token)
    await adoptUser(session?.user)
    return session
  }, [adoptUser])

  const login = useCallback(async (username, password) => {
    const response = await api.post('/auth/login', { username, password })
    return adoptSession(response.data)
  }, [adoptSession])

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const response = await api.post('/auth/password', { currentPassword, newPassword })
    return adoptSession(response.data)
  }, [adoptSession])

  const register = useCallback(async (username, password) => {
    const response = await api.post('/auth/register', { username, password })
    return response.data
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, changePassword, fetchMe }),
    [user, loading, login, register, logout, changePassword, fetchMe]
  )

  return (
    <AuthContext.Provider value={value}>
      {loading ? <Loading /> : children}
    </AuthContext.Provider>
  )
}

/** Restores the session once on mount; returns true until that finished. */
function useRestoredSession(adoptUser) {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const isCancelled = () => cancelled
    const adopt = async (session) => {
      if (session && session !== RETRY_LATER && !cancelled) await adoptUser(session.user)
    }
    const restore = async () => {
      const session = await restoreSession([0, ...RESTORE_RETRY_DELAYS_MS], isCancelled)
      await adopt(session)
      if (!cancelled) setLoading(false)
      if (session === RETRY_LATER) await adopt(await restoreSession(BACKGROUND_RESTORE_DELAYS_MS, isCancelled))
    }
    restore()
    return () => { cancelled = true }
  }, [adoptUser])

  return loading
}

/** The api client (src/api) fires AUTH_EXPIRED_EVENT when a 401 couldn't be fixed by refreshing. */
function useAuthExpiredListener(onExpired) {
  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [onExpired])
}

export const useAuth = () => useContext(AuthContext)

export default AuthContext
