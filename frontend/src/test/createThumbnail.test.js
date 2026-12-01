import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockCompress = vi.fn()
vi.mock('../utils/compressImage', () => ({ default: (...args) => mockCompress(...args) }))

import createThumbnail, { THUMBNAIL_OPTIONS, THUMBNAIL_TIMEOUT_MS } from '../utils/createThumbnail'

const screenshot = new File(['png'], 'shot.png', { type: 'image/png' })

function withCanvas(context) {
  const createElement = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation(tag =>
    tag === 'canvas' ? { getContext: () => context } : createElement(tag))
}

describe('createThumbnail', () => {
  beforeEach(() => {
    mockCompress.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('compresses the screenshot to thumbnail size', async () => {
    withCanvas({})
    const thumbnail = new File(['webp'], 'capture.webp', { type: 'image/webp' })
    mockCompress.mockResolvedValue(thumbnail)

    await expect(createThumbnail(screenshot)).resolves.toBe(thumbnail)
    expect(mockCompress).toHaveBeenCalledWith(screenshot, THUMBNAIL_OPTIONS)
  })

  it('makes none when the browser cannot draw images', async () => {
    withCanvas(null)

    await expect(createThumbnail(screenshot)).resolves.toBeNull()
    expect(mockCompress).not.toHaveBeenCalled()
  })

  it('makes none without a screenshot', async () => {
    await expect(createThumbnail(null)).resolves.toBeNull()
  })

  it('makes none when encoding fails', async () => {
    withCanvas({})
    mockCompress.mockRejectedValue(new Error('decode'))

    await expect(createThumbnail(screenshot)).resolves.toBeNull()
  })

  it('gives up after the timeout so the submission is not held up', async () => {
    vi.useFakeTimers()
    withCanvas({})
    mockCompress.mockReturnValue(new Promise(() => {}))

    const pending = createThumbnail(screenshot)
    await vi.advanceTimersByTimeAsync(THUMBNAIL_TIMEOUT_MS)

    await expect(pending).resolves.toBeNull()
  })
})
