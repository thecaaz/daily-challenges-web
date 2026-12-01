import compressImage from './compressImage'

/**
 * List views show screenshots about 160 px tall (48 px in league tables); 640x400 stays sharp on 2x screens.
 * The server drops thumbnails over 256 KB, so the encoder aims well below that.
 */
export const THUMBNAIL_OPTIONS = Object.freeze({
  maxWidth: 640,
  maxHeight: 400,
  quality: 0.7,
  maxBytes: 200 * 1024,
})

/** A thumbnail must never hold up a submission for long. */
export const THUMBNAIL_TIMEOUT_MS = 3000

const NO_THUMBNAIL = null

/**
 * A small copy of a screenshot for list views. Resolves to null, and never rejects, when the browser cannot
 * draw images, encoding fails or it takes longer than THUMBNAIL_TIMEOUT_MS: the submission then goes out
 * without one and list views show the full screenshot, as before thumbnails existed.
 *
 * @param {File|Blob|null} screenshot
 * @returns {Promise<File|null>}
 */
export default async function createThumbnail(screenshot) {
  if (!screenshot || !canDrawImages()) return NO_THUMBNAIL

  return Promise.race([
    compressImage(screenshot, THUMBNAIL_OPTIONS).catch(() => NO_THUMBNAIL),
    new Promise(resolve => setTimeout(() => resolve(NO_THUMBNAIL), THUMBNAIL_TIMEOUT_MS)),
  ])
}

function canDrawImages() {
  return Boolean(document.createElement('canvas').getContext?.('2d'))
}
