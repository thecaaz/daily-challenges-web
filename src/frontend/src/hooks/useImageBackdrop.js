import { useCallback, useState } from 'react'

const SAMPLE_SIZE = 16

/**
 * The average colour along the edges of a loaded image, so a logo shown with
 * `object-fit: contain` can sit on a matching backdrop. Null until the image
 * loads, or when it cannot be read (cross-origin without CORS).
 *
 * @returns {{ backdrop: string|null, handleLoad: (event) => void }}
 */
export default function useImageBackdrop() {
  const [backdrop, setBackdrop] = useState(null)

  const handleLoad = useCallback(event => {
    setBackdrop(sampleEdgeColor(event.currentTarget))
  }, [])

  return { backdrop, handleLoad }
}

/** The average opaque edge colour of a loaded image as "rgb(r, g, b)", or null when it can't be read. */
export function sampleEdgeColor(image) {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = SAMPLE_SIZE
    canvas.height = SAMPLE_SIZE
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return null
    context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
    const pixels = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data
    return averageOpaqueEdge(pixels)
  } catch {
    return null
  }
}

function averageOpaqueEdge(pixels) {
  const total = [0, 0, 0]
  let count = 0
  for (let index = 0; index < SAMPLE_SIZE * SAMPLE_SIZE; index++) {
    const x = index % SAMPLE_SIZE
    const y = Math.floor(index / SAMPLE_SIZE)
    const isEdge = x === 0 || y === 0 || x === SAMPLE_SIZE - 1 || y === SAMPLE_SIZE - 1
    const alpha = pixels[index * 4 + 3]
    if (!isEdge || alpha < 128) continue
    total[0] += pixels[index * 4]
    total[1] += pixels[index * 4 + 1]
    total[2] += pixels[index * 4 + 2]
    count++
  }
  if (count === 0) return null
  const [red, green, blue] = total.map(sum => Math.round(sum / count))
  return `rgb(${red}, ${green}, ${blue})`
}
