/** HTTP status checks for HttpErrors (see httpClient.js). */
const UNAUTHORIZED = 401
const NOT_FOUND = 404
const TOO_MANY_REQUESTS = 429
const FIRST_SERVER_ERROR = 500

export const isUnauthorizedError = error => error?.response?.status === UNAUTHORIZED

export const isNotFoundError = error => error?.response?.status === NOT_FOUND

/**
 * A failure that says nothing about the request itself: rate limited (429), a server error (5xx) or no
 * response at all (offline, timeout). Retrying later may succeed.
 */
export const isRetryLaterError = error => {
  const status = error?.response?.status
  if (status === undefined) return error?.name === 'HttpError'
  return status === TOO_MANY_REQUESTS || status >= FIRST_SERVER_ERROR
}
