import { useEffect, useState } from 'react'
import { sampleEdgeColor } from './useImageBackdrop'

/**
 * The average edge colour of the image at `src` (loaded off-screen), for
 * places that draw the image where it can't report its own load, like an
 * SVG planet. Null while loading, without `src`, or when it can't be read.
 */
export default function useUrlBackdrop(src) {
  const [backdrop, setBackdrop] = useState(null)

  useEffect(() => {
    setBackdrop(null)
    if (!src) return undefined
    let isCurrent = true
    const image = new Image()
    image.onload = () => { if (isCurrent) setBackdrop(sampleEdgeColor(image)) }
    image.src = src
    return () => { isCurrent = false }
  }, [src])

  return backdrop
}
