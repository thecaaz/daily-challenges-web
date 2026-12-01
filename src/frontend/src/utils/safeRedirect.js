const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/ // eslint-disable-line no-control-regex -- matching control characters is the point

/**
 * Only allow in-app redirect targets: a path that starts with a single '/'.
 * Rejects absolute URLs ('https://evil.com'), protocol-relative URLs
 * ('//evil.com'), control characters and any backslash: browsers read '\' as '/',
 * and React Router 6 has open-redirect bugs with backslashes in paths that only v7
 * fixes (GHSA-wrjc-x8rr-h8h6). No in-app path contains one.
 */
export function getSafeRedirect(value, fallback = '/') {
  if (typeof value !== 'string' || value.length === 0) return fallback
  if (!value.startsWith('/')) return fallback
  if (value.startsWith('//') || value.includes('\\')) return fallback
  if (CONTROL_CHARACTERS.test(value)) return fallback
  return value
}

export function isSafeRedirect(value) {
  return getSafeRedirect(value, null) !== null
}

/** Build a login/register URL that carries the redirect target along. */
export function withRedirect(path, redirect) {
  const safe = getSafeRedirect(redirect, null)
  if (!safe || safe === '/') return path
  return `${path}?redirect=${encodeURIComponent(safe)}`
}

export default getSafeRedirect
