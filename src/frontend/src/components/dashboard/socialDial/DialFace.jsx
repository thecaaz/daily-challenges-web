import React from 'react'
import { Box } from '@mui/material'
import { alpha } from '@mui/material/styles'
import DialPlayers from './DialPlayers'
import { DIAL, arcPath, pointAt, round } from './dialGeometry'
import { clockAfterStart, formatClock, fractionOfWindow } from '../../../utils/scoringWindow'
import { podiumColors } from '../../../styles/tokens'

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const LABELLED_HOURS = HOURS.filter(hour => hour > 0 && hour % 3 === 0)
const OUTER_EDGE = DIAL.radius + DIAL.ringWidth / 2
const fractionOfHour = hour => hour / 24

const dialSx = color => theme => ({
  width: '100%',
  height: '100%',
  display: 'block',
  overflow: 'visible',
  '& .track': { fill: 'none', stroke: alpha(theme.palette.text.primary, 0.08) },
  '& .elapsed': { fill: 'none', stroke: alpha(color, 0.3), strokeLinecap: 'round' },
  '& .tick': { stroke: alpha(theme.palette.text.secondary, 0.6), strokeWidth: 1.5 },
  '& .hour-label': { fill: theme.palette.text.secondary, fontSize: 11 },
  '& .reset-label': { fill: theme.palette.text.primary, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em' },
  '& .reset-mark': { stroke: theme.palette.text.primary, strokeWidth: 3, strokeLinecap: 'round' },
  '& .now': { fill: color, stroke: theme.palette.background.paper, strokeWidth: 3 },
  '& .stem': { stroke: alpha(theme.palette.text.primary, 0.25), strokeWidth: 1.5 },
  '& .other': { fill: alpha(theme.palette.text.secondary, 0.55), stroke: theme.palette.background.paper, strokeWidth: 2 },
  '& .avatar circle': { stroke: theme.palette.background.paper, strokeWidth: 2.5 },
  '& .avatar.viewer circle': { fill: theme.palette.primary.dark, stroke: theme.palette.primary.main, strokeWidth: 3 },
  '& .avatar text': { fill: '#fff', fontWeight: 700, textAnchor: 'middle', pointerEvents: 'none' },
  '& .crown': { fill: podiumColors[1], stroke: podiumColors.ink, strokeWidth: 1, strokeLinejoin: 'round' },
  '& .ghost': { fill: 'none', stroke: theme.palette.text.secondary, strokeWidth: 1.5, strokeDasharray: '4 3' },
  '& .ghost-label': { fill: theme.palette.text.secondary, fontSize: 11, fontWeight: 600, textAnchor: 'middle' },
  '& [tabindex]': { outline: 'none', cursor: 'default' },
  '& [tabindex]:focus-visible circle': { stroke: theme.palette.text.primary, strokeWidth: 3 },
})

/**
 * The game's 24-hour scoring day as a ring: elapsed time filled in, "now"
 * as a dot, and every player of the day at the time they played.
 *
 * @param {{ game: object, window: { start: Date, end: Date }, table: object, color: string, now: Date }} props
 */
export default function DialFace({ game, window, table, color, now }) {
  const elapsed = fractionOfWindow(window, now)
  const nowPoint = pointAt(DIAL.radius, elapsed)
  const hasViewerPlayed = table.rows.some(row => row.isViewer)
  const label = `${game.name} scoring day from ${formatClock(window.start)} to ${formatClock(window.end)}: ${table.rows.length} players placed at the time they played`

  return (
    <Box component="svg" viewBox={DIAL.viewBox} role="group" aria-label={label} sx={dialSx(color)}>
      <circle className="track" cx={DIAL.center} cy={DIAL.center} r={DIAL.radius} strokeWidth={DIAL.ringWidth} />
      {elapsed > 0.002 && <path className="elapsed" d={arcPath(DIAL.radius, elapsed)} strokeWidth={DIAL.ringWidth} />}
      <HourTicks window={window} />
      <line className="reset-mark" x1={DIAL.center} y1={DIAL.center - OUTER_EDGE - 4} x2={DIAL.center} y2={DIAL.center - DIAL.radius + DIAL.ringWidth / 2 + 4} />
      <circle className="now" cx={round(nowPoint.x)} cy={round(nowPoint.y)} r={9} />
      <DialPlayers table={table} window={window} />
      {!hasViewerPlayed && <GhostViewer fraction={elapsed} />}
    </Box>
  )
}

function HourTicks({ window }) {
  return (
    <g aria-hidden="true">
      {HOURS.map(hour => <HourTick key={hour} hour={hour} />)}
      {LABELLED_HOURS.map(hour => {
        const point = pointAt(OUTER_EDGE + 16, fractionOfHour(hour))
        return (
          <text key={hour} className="hour-label" x={round(point.x)} y={round(point.y + labelDrop(point.y))} textAnchor={labelAnchor(point.x)}>
            {clockAfterStart(window, hour)}
          </text>
        )
      })}
      <text className="reset-label" x={DIAL.center} y={DIAL.center - OUTER_EDGE - 18} textAnchor="middle">
        RESET {formatClock(window.start)}
      </text>
    </g>
  )
}

/** Labels below the centre hang under their point, labels above sit on it. */
function labelDrop(y) {
  return y > DIAL.center + 10 ? 10 : 4
}

/** Labels left of the dial end at their point and right of it start there, so they never touch the ticks. */
function labelAnchor(x) {
  if (x < DIAL.center - 10) return 'end'
  if (x > DIAL.center + 10) return 'start'
  return 'middle'
}

function HourTick({ hour }) {
  const isMajor = hour % 3 === 0
  const inner = pointAt(OUTER_EDGE + 3, fractionOfHour(hour))
  const outer = pointAt(OUTER_EDGE + (isMajor ? 11 : 7), fractionOfHour(hour))
  return <line className="tick" x1={round(inner.x)} y1={round(inner.y)} x2={round(outer.x)} y2={round(outer.y)} />
}

function GhostViewer({ fraction }) {
  const point = pointAt(DIAL.innerLaneRadius, fraction)
  return (
    <g aria-hidden="true">
      <circle className="ghost" cx={round(point.x)} cy={round(point.y)} r={20} />
      <text className="ghost-label" x={round(point.x)} y={round(point.y + 4)}>You?</text>
    </g>
  )
}
