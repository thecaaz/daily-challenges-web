import formatNumber from './formatNumber'
import { viewerRowOf } from './dayTable'

/**
 * How today's round between the viewer and `rival` stands, from the rows of a
 * game's day: "150 – 137", "waiting for Mira", "Mira has played" (the score is
 * hidden until the viewer plays) or "nobody has played".
 */
export function describeDuelToday(rival, rows) {
  const viewerRow = viewerRowOf(rows)
  const rivalRow = rows.find(row => row.userId === rival.userId)
  if (viewerRow && rivalRow) return `${formatNumber(viewerRow.score)} – ${formatNumber(rivalRow.score)}`
  if (viewerRow) return `waiting for ${rival.username}`
  if (rivalRow) return `${rival.username} has played`
  return 'nobody has played'
}
