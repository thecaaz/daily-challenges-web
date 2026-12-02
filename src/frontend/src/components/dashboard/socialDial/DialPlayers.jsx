import React from 'react'
import { Tooltip } from '@mui/material'
import { DIAL, assignLanes, outwardDegrees, pointAt, round } from './dialGeometry'
import { formatClock, fractionOfWindow } from '../../../utils/scoringWindow'
import { initialsOf } from '../../../utils/dayTable'
import { playerAvatarColor } from '../../../styles/tokens'
import formatNumber from '../../../utils/formatNumber'

const VIEWER_SIZE = 22
const FRIEND_SIZE = 18
const OTHER_SIZE = 7

/**
 * Everyone who played today, at the time they played: the viewer and friends
 * as avatars (moved to an inner lane when crowded), other players as small
 * dots on the ring. The leader wears a crown once ranks are known.
 */
export default function DialPlayers({ table, window }) {
  const placed = table.rows.map(row => ({ row, fraction: fractionOfWindow(window, row.submittedAt) }))
  const others = placed.filter(({ row }) => !row.isViewer && !row.isFriend)
  const people = placed.filter(({ row }) => row.isViewer || row.isFriend).sort((a, b) => a.fraction - b.fraction)
  const markers = people.map(({ row, fraction }) => ({ fraction, size: row.isViewer ? VIEWER_SIZE : FRIEND_SIZE }))
  const lanes = assignLanes(markers)
  const describe = row => describePlayer(row, table.rows.length)

  return (
    <g>
      {others.map(({ row, fraction }) => (
        <OtherPlayerDot key={row.key} row={row} fraction={fraction} label={describe(row)} />
      ))}
      {people.map(({ row, fraction }, index) => (
        <PlayerAvatarMarker key={row.key} row={row} fraction={fraction} lane={lanes[index]} size={markers[index].size} label={describe(row)} />
      ))}
    </g>
  )
}

function OtherPlayerDot({ row, fraction, label }) {
  const point = pointAt(DIAL.radius, fraction)
  return (
    <Tooltip title={label}>
      <g tabIndex={0} role="img" aria-label={label}>
        <circle className="other" cx={round(point.x)} cy={round(point.y)} r={OTHER_SIZE} />
        {row.rank === 1 && <Crown point={point} size={OTHER_SIZE} fraction={fraction} />}
      </g>
    </Tooltip>
  )
}

function PlayerAvatarMarker({ row, fraction, lane, size, label }) {
  const point = pointAt(lane.laneRadius, fraction)
  const ringPoint = pointAt(DIAL.radius, fraction)
  const fill = row.isViewer ? undefined : playerAvatarColor(row.userId)
  return (
    <>
      {lane.isInner && <line className="stem" x1={round(ringPoint.x)} y1={round(ringPoint.y)} x2={round(point.x)} y2={round(point.y)} />}
      <Tooltip title={label}>
        <g className={row.isViewer ? 'avatar viewer' : 'avatar'} tabIndex={0} role="img" aria-label={label}>
          <circle cx={round(point.x)} cy={round(point.y)} r={size} style={{ fill }} />
          <text x={round(point.x)} y={round(point.y + 4)} style={{ fontSize: row.isViewer ? 12 : 11 }}>
            {row.isViewer ? 'You' : initialsOf(row.username)}
          </text>
          {row.rank === 1 && <Crown point={point} size={size} fraction={fraction} />}
        </g>
      </Tooltip>
    </>
  )
}

function Crown({ point, size, fraction }) {
  const top = -size - 1
  return (
    <path
      className="crown"
      transform={`translate(${round(point.x)} ${round(point.y)}) rotate(${round(outwardDegrees(fraction))})`}
      d={`M-11 ${top} l-2 -13 l7 6 l6 -10 l6 10 l7 -6 l-2 13z`}
    />
  )
}

function describePlayer(row, playerCount) {
  const name = row.isViewer ? 'You' : row.username
  const played = `played ${formatClock(row.submittedAt)}`
  if (row.rank == null) return `${name}, ${played}`
  return `${name}: ${formatNumber(row.score)}, #${row.rank} of ${playerCount}, ${played}`
}
