import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SHIP_IDLE } from './useOrbitPlan'

const COUNTDOWN_FROM = 3
const COUNTDOWN_STEP_MS = 450
const FLIGHT_MS = 1100
const SHIP_HOVER = 18
const PLAYER_ROUTE = '/dashboard/play'

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * The favourites player's launch: a 3-2-1 countdown over the orbit map, the
 * ship flying to the first planet in the queue, then the player opens. The
 * map is scrolled into view first, since the Launch button may be far below
 * it on a phone. Launching again during the sequence skips the rest of it;
 * with reduced motion the player opens straight away.
 *
 * @param {{ x: number, y: number, radius: number }|null} firstTarget - the first queued planet.
 * @param {{ current: Element|null }} mapRef - the orbit map.
 * @returns {{ countdown: number|null, ship: { x: number, y: number, angle: number }, isLaunching: boolean, launch: () => void }}
 */
export default function useLaunchSequence(firstTarget, mapRef) {
  const navigate = useNavigate()
  const [countdown, setCountdown] = useState(null)
  const [ship, setShip] = useState(SHIP_IDLE)
  const [isLaunching, setIsLaunching] = useState(false)
  const timers = useRef({ interval: null, frame: null })

  useEffect(() => () => {
    clearInterval(timers.current.interval)
    cancelAnimationFrame(timers.current.frame)
  }, [])

  const fly = useCallback(() => {
    const target = { x: firstTarget.x, y: firstTarget.y - firstTarget.radius - SHIP_HOVER }
    const startedAt = performance.now()
    const step = now => {
      const progress = Math.min(1, (now - startedAt) / FLIGHT_MS)
      setShip(shipAlongCurve(SHIP_IDLE, target, easeInOut(progress)))
      if (progress < 1) timers.current.frame = requestAnimationFrame(step)
      else navigate(PLAYER_ROUTE)
    }
    timers.current.frame = requestAnimationFrame(step)
  }, [firstTarget, navigate])

  const launch = useCallback(() => {
    if (isLaunching || !firstTarget || prefersReducedMotion()) {
      navigate(PLAYER_ROUTE)
      return
    }
    mapRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    setIsLaunching(true)
    setCountdown(COUNTDOWN_FROM)
    let remaining = COUNTDOWN_FROM
    timers.current.interval = setInterval(() => {
      remaining -= 1
      if (remaining > 0) {
        setCountdown(remaining)
        return
      }
      clearInterval(timers.current.interval)
      setCountdown(null)
      fly()
    }, COUNTDOWN_STEP_MS)
  }, [firstTarget, isLaunching, mapRef, navigate, fly])

  return { countdown, ship, isLaunching, launch }
}

const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

/** A point on a curved (quadratic) path from `from` to `to`, nose along the path. */
function shipAlongCurve(from, to, t) {
  const control = { x: (from.x + to.x) / 2 + (to.y - from.y) * 0.3, y: (from.y + to.y) / 2 - (to.x - from.x) * 0.3 }
  const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * control.x + t ** 2 * to.x
  const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * control.y + t ** 2 * to.y
  const dx = 2 * (1 - t) * (control.x - from.x) + 2 * t * (to.x - control.x)
  const dy = 2 * (1 - t) * (control.y - from.y) + 2 * t * (to.y - control.y)
  return { x, y, angle: t < 1 ? (Math.atan2(dy, dx) * 180) / Math.PI + 90 : 0 }
}
