import { api } from './clients'
import { setAccessToken, withBearer } from './accessToken'
import { refreshSession } from './sessionRefresh'
import { isRetryLaterError, isUnauthorizedError } from './httpStatus'

/** Fired on window when the session can't be refreshed; AuthContext clears the user. */
export const AUTH_EXPIRED_EVENT = 'auth:expired'

/** Auth endpoints whose 401 means "bad credentials"/"no session", never "token expired". */
const NO_REFRESH_URL = /\/auth\/(login|register|refresh|logout)(\b|\/|\?|$)/

/** Requests that got a 401 while the interceptor's refresh was running. */
let isRefreshing = false
let waitingRequests = []

/**
 * Response error interceptor: on a 401 refreshes the session once and retries
 * the request with the new token; requests failing meanwhile wait for that
 * refresh. When the refresh fails the token is cleared and
 * AUTH_EXPIRED_EVENT fires, unless it failed only for now (rate limited,
 * server error, offline): the session is kept and the request just fails.
 */
export async function refreshOnUnauthorized(error) {
  const request = error.config
  if (!request || !canRefreshFor(error, request)) return Promise.reject(error)

  request._retry = true
  return isRefreshing ? retryAfterRefreshInFlight(request, error) : refreshAndRetry(request, error)
}

const canRefreshFor = (error, request) =>
  isUnauthorizedError(error) && !request._retry && !NO_REFRESH_URL.test(request.url || '')

/** Waits for the refresh in flight; on failure surfaces the error to report (see failureFor). */
const retryAfterRefreshInFlight = (request, error) =>
  new Promise((resolve, reject) => {
    waitingRequests.push({ resolve, reject })
  }).then(
    token => retryWithToken(request, token),
    refreshError => Promise.reject(failureFor(error, refreshError))
  )

const refreshAndRetry = async (request, error) => {
  isRefreshing = true
  let newToken = null
  try {
    newToken = await refreshSession()
    resolveWaitingRequests(newToken)
  } catch (refreshError) {
    rejectWaitingRequests(refreshError)
    if (!isRetryLaterError(refreshError)) endSession()
    return Promise.reject(failureFor(error, refreshError))
  } finally {
    isRefreshing = false
  }
  return retryWithToken(request, newToken)
}

const retryWithToken = (request, token) => api.request(withBearer(request, token))

const resolveWaitingRequests = (token) => {
  waitingRequests.forEach(waiting => waiting.resolve(token))
  waitingRequests = []
}

const rejectWaitingRequests = (error) => {
  waitingRequests.forEach(waiting => waiting.reject(error))
  waitingRequests = []
}

/**
 * The request's own 401 when the session is over; the refresh's error when it failed only for now, so callers
 * that treat a 401 as "logged out" (e.g. fetchMe) don't drop a session that still exists.
 */
const failureFor = (requestError, refreshError) => (isRetryLaterError(refreshError) ? refreshError : requestError)

const endSession = () => {
  setAccessToken(null)
  notifyAuthExpired()
}

const notifyAuthExpired = () => {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
  }
}
