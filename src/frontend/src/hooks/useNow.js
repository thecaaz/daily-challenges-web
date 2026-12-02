import { useEffect, useState } from 'react'

/** The current time, refreshed every `intervalMs` milliseconds. */
export default function useNow(intervalMs) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])

  return now
}
