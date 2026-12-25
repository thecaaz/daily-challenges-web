import React, { useId } from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import OrbitPlanet from './OrbitPlanet'
import { orbitMapSx, countdownSx } from './orbitMapStyles'
import { ORBIT, TICK_HOURS, pointAt, round, trailPath } from '../../utils/orbitGeometry'
import { formatClock } from '../../utils/scoringWindow'
import getTokens, { gameAccentColor } from '../../styles/tokens'
import { monoSmallSx } from './missionStyles'

const LEGEND = ['Bright planet = to play', 'Ghost + flag = landed', 'Gate = daily reset', 'Ship = favorites player']
const MAP_LABEL = 'Orbit map. Each planet is a game, wearing its image. It moves toward the reset gate at the top; distance to the gate is the time left. Select a planet to lock on.'

/**
 * The orbit map: one ring per game, each planet as far clockwise from the
 * reset gate as it has hours left, with its trail to the gate. The sun
 * shows the time; the ship is the favourites player. During a launch the
 * 3-2-1 countdown covers the map.
 *
 * @param {{ orbit: { missionGames: object[], plan: Map<number, object>, freshLandingIds: Set<number>, launch: object, now: Date },
 *   selection: { targetId?: number, previewedId: number|null, onSelect: Function, onPreview: Function }, mapRef: object }} props
 */
export default function OrbitMap({ orbit, selection, mapRef }) {
  const { missionGames, plan, freshLandingIds, launch, now } = orbit
  const { palette } = useTheme()
  const idPrefix = useId().replace(/:/g, '')
  const colorOf = gameId => gameAccentColor(gameId, palette.mode)

  return (
    <Box ref={mapRef} sx={{ position: 'relative' }}>
      <Box component="svg" viewBox={ORBIT.viewBox} role="group" aria-label={MAP_LABEL} sx={orbitMapSx}>
        <MapDefs idPrefix={idPrefix} sun={getTokens(palette.mode).sun} />
        {missionGames.map(entry => <circle key={entry.id} className="orbit" cx={ORBIT.center} cy={ORBIT.center} r={plan.get(entry.id).orbitRadius} />)}
        <TickLabels />
        <ResetGate />
        {missionGames.map(entry => (
          <path key={entry.id} className={`trail${entry.isLanded ? ' landed' : ''}`} d={trailPath(plan.get(entry.id).orbitRadius, entry.hoursLeft)} style={{ stroke: colorOf(entry.id) }} />
        ))}
        <circle className="sun-glow" cx={ORBIT.center} cy={ORBIT.center} r={ORBIT.sunRadius} />
        <circle cx={ORBIT.center} cy={ORBIT.center} r={ORBIT.sunRadius} fill={`url(#${idPrefix}-sun)`} />
        <text className="sun-time" x={ORBIT.center} y={ORBIT.center + 8} textAnchor="middle">{formatClock(now)}</text>
        {missionGames.map(entry => (
          <OrbitPlanet
            key={entry.id}
            entry={entry}
            planet={plan.get(entry.id)}
            look={{ color: colorOf(entry.id), idPrefix, isFreshlyLanded: freshLandingIds.has(entry.id) }}
            selection={selection}
          />
        ))}
        <Ship ship={launch.ship} />
      </Box>
      {launch.countdown !== null && <Box aria-live="assertive" sx={countdownSx}>{launch.countdown}</Box>}
      <Box aria-hidden="true" sx={{ ...monoSmallSx, display: 'flex', flexWrap: 'wrap', gap: '6px 16px', justifyContent: 'center', mt: 0.5, mb: 1.25 }}>
        {LEGEND.map(text => <Typography key={text} component="span" sx={{ font: 'inherit' }}>{text}</Typography>)}
      </Box>
    </Box>
  )
}

function MapDefs({ idPrefix, sun }) {
  return (
    <defs>
      <filter id={`${idPrefix}-blur`} x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="8" /></filter>
      <filter id={`${idPrefix}-grey`}><feColorMatrix type="saturate" values="0" /></filter>
      <radialGradient id={`${idPrefix}-shade`} cx=".32" cy=".28" r=".85">
        <stop offset="0" stopColor="#fff" stopOpacity=".28" />
        <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity=".6" />
      </radialGradient>
      <radialGradient id={`${idPrefix}-sun`}>
        <stop offset="0" stopColor={sun[0]} />
        <stop offset=".5" stopColor={sun[1]} />
        <stop offset="1" stopColor={sun[2]} />
      </radialGradient>
    </defs>
  )
}

function TickLabels() {
  return (
    <g aria-hidden="true">
      {TICK_HOURS.map(hours => {
        const point = pointAt(ORBIT.tickRadius, hours)
        return <text key={hours} className="tick" x={round(point.x)} y={round(point.y + 5)} textAnchor="middle">T-{hours}h</text>
      })}
    </g>
  )
}

function ResetGate() {
  const c = ORBIT.center
  return (
    <g aria-hidden="true">
      <path className="gate" d={`M${c - 26} -4 h52 M${c - 26} -4 v12 M${c + 26} -4 v12`} />
      <path className="gate-arrow" d={`M${c - 9} 6 L${c + 9} 6 L${c} 20 Z`} />
      <text className="gate-label" x={c} y={-14} textAnchor="middle">RESET GATE</text>
    </g>
  )
}

function Ship({ ship }) {
  return (
    <g className="ship" aria-hidden="true" transform={`translate(${round(ship.x)} ${round(ship.y)}) rotate(${round(ship.angle)})`}>
      <path className="ship-flame" d="M-5 10 L0 22 L5 10Z" />
      <path className="ship-body" d="M0 -16 C8 -8 8 4 6 10 H-6 C-8 4 -8 -8 0 -16Z" />
    </g>
  )
}
