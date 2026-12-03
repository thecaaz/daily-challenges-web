import { lazy } from 'react'

const RenderNothing = () => null

/**
 * React.lazy for optional parts of the always-visible header: if the chunk fails to load (offline, a stale
 * deployment), the part renders nothing instead of throwing, which would unmount the whole app (the header sits
 * outside the page error boundary).
 */
export default function lazyOrNothing(load) {
  return lazy(() => load().catch(() => ({ default: RenderNothing })))
}
