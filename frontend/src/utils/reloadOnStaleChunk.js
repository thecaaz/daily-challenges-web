const RELOADED_AT_KEY = 'staleChunkReloadAt'
/** A second failure this soon after a reload is a real outage, not a stale tab: let the error boundary show it. */
const RELOAD_GUARD_MS = 10_000

/**
 * A tab opened before a deploy still runs the old index.html, whose lazy route chunks no longer exist on
 * the server. Vite reports the failed import as `vite:preloadError`; reloading fetches the new app.
 * Reloads at most once per RELOAD_GUARD_MS, so a missing chunk can never cause a reload loop.
 *
 * @param {Window} [target]
 */
export default function reloadOnStaleChunk(target = window) {
  target.addEventListener('vite:preloadError', event => {
    if (reloadedRecently(target)) return
    rememberReload(target)
    event.preventDefault()
    target.location.reload()
  })
}

function reloadedRecently(target) {
  try {
    const reloadedAt = Number(target.sessionStorage.getItem(RELOADED_AT_KEY) || 0)
    return Date.now() - reloadedAt < RELOAD_GUARD_MS
  } catch {
    return true
  }
}

/** Without sessionStorage, reloadedRecently() is always true, so no reload ever depends on this write. */
const ignoreStorageUnavailable = () => {}

function rememberReload(target) {
  try {
    target.sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()))
  } catch (error) {
    ignoreStorageUnavailable(error)
  }
}
