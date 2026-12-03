import { lazy } from 'react'

const RenderNothing = () => null

/**
 * React.lazy for optional parts of the always-visible header: if the chunk fails to load (offline, a stale
 * deployment), <Fallback> renders instead of a thrown error, which would unmount the whole app (the header sits
 * outside the page error boundary). By default it renders nothing; pass a fallback where the user is waiting for
 * the part, so they learn it didn't load.
 */
export default function lazyOrNothing(load, Fallback = RenderNothing) {
  return lazy(() => load().catch(() => ({ default: Fallback })))
}
