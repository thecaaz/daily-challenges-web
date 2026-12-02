import { useEffect, useRef } from 'react'
import { scoringWindowOf } from '../utils/scoringWindow'

/** Lets the server roll over to the new scoring day before the refetch. */
const ROLLOVER_GRACE_MS = 1500

/**
 * Calls `onRollover` shortly after the soonest of the games' scoring days
 * ends, so the page can load the new day. Waits for the next one after the
 * games are reloaded.
 */
export default function useScoringDayRollover(games, onRollover) {
  const onRolloverRef = useRef(onRollover)

  useEffect(() => {
    onRolloverRef.current = onRollover
  }, [onRollover])

  const nextResetMs = soonestResetAfter(games, Date.now())

  useEffect(() => {
    if (nextResetMs == null) return undefined
    const delay = nextResetMs - Date.now() + ROLLOVER_GRACE_MS
    const timer = setTimeout(() => onRolloverRef.current?.(), Math.max(0, delay))
    return () => clearTimeout(timer)
  }, [nextResetMs])
}

function soonestResetAfter(games, nowMs) {
  const resets = games
    .map(game => scoringWindowOf(game)?.end.getTime())
    .filter(endMs => endMs != null && endMs > nowMs)
  return resets.length > 0 ? Math.min(...resets) : null
}
