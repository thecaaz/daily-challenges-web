import { useState, useEffect, useRef } from 'react'
import { Box } from '@mui/material'
import parseUtcDate from '../utils/parseUtcDate'
import { formatHms } from '../utils/formatDuration'

const TICK_MS = 1000
const countdownSx = { fontVariantNumeric: 'tabular-nums' }

/**
 * Small grace period after the reset before `onExpire` fires, so the server has
 * rolled over to the new scoring day when the parent refetches.
 */
const EXPIRE_GRACE_MS = 1500

/**
 * Counts down to `targetDate` (UTC), as plain text in the surrounding colour
 * (e.g. inside a pill). Calls `onExpire` once per target date when
 * the countdown reaches zero, so the parent can refetch the game; a stale
 * target never loops.
 */
export default function Countdown({ targetDate, onExpire }) {
  const remaining = useRemainingTime(targetDate, onExpire)

  if (remaining === null) return null

  if (remaining === 0) return <Box component="span">Reset complete!</Box>

  return (
    <Box component="span" sx={countdownSx}>
      Resets in {formatHms(remaining)}
    </Box>
  )
}

/** Milliseconds until `targetDate` (0 once reached), or null when it is invalid. */
function useRemainingTime(targetDate, onExpire) {
  const [remaining, setRemaining] = useState(null)
  const onExpireRef = useRef(onExpire)

  useEffect(() => {
    onExpireRef.current = onExpire
  }, [onExpire])

  useEffect(() => {
    const target = parseUtcDate(targetDate)
    if (isNaN(target.getTime())) {
      setRemaining(null)
      return
    }

    let interval = null
    let expireTimer = null
    const stopTicking = () => {
      if (interval) clearInterval(interval)
      interval = null
    }
    const scheduleExpireOnce = () => {
      if (!expireTimer) expireTimer = setTimeout(() => { onExpireRef.current?.() }, EXPIRE_GRACE_MS)
    }
    const tick = () => {
      const diff = target.getTime() - Date.now()
      if (diff > 0) {
        setRemaining(diff)
        return
      }
      setRemaining(0)
      stopTicking()
      scheduleExpireOnce()
    }

    interval = setInterval(tick, TICK_MS)
    tick()
    return () => {
      stopTicking()
      if (expireTimer) clearTimeout(expireTimer)
    }
  }, [targetDate])

  return remaining
}
