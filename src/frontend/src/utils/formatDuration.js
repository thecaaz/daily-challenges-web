const MS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600

const pad = value => String(value).padStart(2, '0')

/** "08:39:12": hours, minutes and seconds of a duration in milliseconds. */
export function formatHms(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / MS_PER_SECOND)
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR)
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE)
  const seconds = totalSeconds % SECONDS_PER_MINUTE
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}
