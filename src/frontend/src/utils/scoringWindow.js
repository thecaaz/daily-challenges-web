import parseUtcDate from './parseUtcDate'

export { formatHms } from './formatDuration'

const MS_PER_MINUTE = 60 * 1000
const MS_PER_HOUR = 60 * MS_PER_MINUTE

const pad = value => String(value).padStart(2, '0')

/**
 * The game's current scoring day as Dates (start inclusive, end exclusive),
 * from the server's UTC range; null when the range is missing or invalid.
 */
export function scoringWindowOf(game) {
  const start = parseUtcDate(game?.currentScoringDayUtcStart)
  const end = parseUtcDate(game?.currentScoringDayUtcEnd)
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) return null
  return { start, end }
}

/** How far `date` lies into the window, from 0 (start) to 1 (end), clamped. */
export function fractionOfWindow(window, date) {
  const span = window.end.getTime() - window.start.getTime()
  const fraction = (date.getTime() - window.start.getTime()) / span
  return Math.min(1, Math.max(0, fraction))
}

/** Milliseconds until the window closes; 0 once it has. */
export function msUntilReset(window, now) {
  return Math.max(0, window.end.getTime() - now.getTime())
}

/** The games ordered by when their scoring day ends, soonest first; those without a scoring window come last. */
export function soonestResetFirst(games) {
  const resetsAt = game => scoringWindowOf(game)?.end.getTime() ?? Number.MAX_SAFE_INTEGER
  return [...games].sort((a, b) => resetsAt(a) - resetsAt(b))
}

/** "8h 39m", or "39m" under an hour. */
export function formatTimeLeft(milliseconds) {
  const totalMinutes = Math.floor(milliseconds / MS_PER_MINUTE)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours > 0 ? `${hours}h ${pad(minutes)}m` : `${minutes}m`
}

/** "8h", or "39m" under an hour, where there is no room for formatTimeLeft. */
export function formatHoursLeft(milliseconds) {
  return milliseconds >= MS_PER_HOUR ? `${Math.floor(milliseconds / MS_PER_HOUR)}h` : formatTimeLeft(milliseconds)
}

/** Local 24-hour clock time, "14:08". */
export function formatClock(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Local clock time `hours` after the window opened, for the dial's hour labels. */
export function clockAfterStart(window, hours) {
  return formatClock(new Date(window.start.getTime() + hours * MS_PER_HOUR))
}
