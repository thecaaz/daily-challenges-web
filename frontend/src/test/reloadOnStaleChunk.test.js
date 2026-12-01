import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import reloadOnStaleChunk from '../utils/reloadOnStaleChunk'

function fakeWindow() {
  const target = new EventTarget()
  const storage = new Map()
  target.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  }
  target.location = { reload: vi.fn() }
  return target
}

function failChunkLoad(target) {
  const event = new Event('vite:preloadError', { cancelable: true })
  target.dispatchEvent(event)
  return event
}

describe('reloadOnStaleChunk', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T10:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('reloads the page once when a lazy chunk fails to load', () => {
    const target = fakeWindow()
    reloadOnStaleChunk(target)

    const event = failChunkLoad(target)

    expect(target.location.reload).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
  })

  it('lets a second failure right after a reload reach the error boundary', () => {
    const target = fakeWindow()
    reloadOnStaleChunk(target)
    failChunkLoad(target)

    const second = failChunkLoad(target)

    expect(target.location.reload).toHaveBeenCalledTimes(1)
    expect(second.defaultPrevented).toBe(false)
  })

  it('reloads again for a failure long after the last reload', () => {
    const target = fakeWindow()
    reloadOnStaleChunk(target)
    failChunkLoad(target)

    vi.advanceTimersByTime(60_000)
    failChunkLoad(target)

    expect(target.location.reload).toHaveBeenCalledTimes(2)
  })

  it('never reloads when sessionStorage is unavailable', () => {
    const target = fakeWindow()
    target.sessionStorage = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } }
    reloadOnStaleChunk(target)

    const event = failChunkLoad(target)

    expect(target.location.reload).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })
})
