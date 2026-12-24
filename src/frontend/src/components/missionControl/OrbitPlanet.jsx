import React from 'react'
import { round } from '../../utils/orbitGeometry'
import imageUrl from '../../utils/imageUrl'
import useUrlBackdrop from '../../hooks/useUrlBackdrop'
import { URGENT_MS } from './missionStyles'

const LANDED_TEXTURE_OPACITY = 0.32
const FALLBACK_SURFACE = '#2b2e2f'
const RING = Object.freeze({ rx: 1.4, ry: 0.38, tilt: 'rotate(-16)' })
const LANDED_DASHES = Object.freeze({ ring: '4 5', rim: '5 5' })
/** Planets are small on phones; this much around them reacts to a tap as well. */
const TAP_MARGIN = 8

/**
 * A game as a planet: its image clipped to a shaded sphere with an
 * atmosphere in the game's colour and a ring; glowing while still to play, a
 * ghost with a planted flag once landed, a dashed gold lock when selected,
 * and a two-line label.
 */
export default function OrbitPlanet({ entry, planet, look, selection }) {
  const { radius: R, isLanded, label } = planet
  const { color, idPrefix, isFreshlyLanded } = look
  const isTarget = entry.id === selection.targetId
  const select = () => selection.onSelect(entry.id)
  const handleKeyDown = event => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    select()
  }

  const stateClasses = {
    landed: isLanded,
    selected: isTarget,
    previewed: entry.id === selection.previewedId,
    urgent: !isLanded && entry.msLeft < URGENT_MS,
    'just-landed': isFreshlyLanded,
  }

  return (
    <g
      className={classNames('planet', stateClasses)}
      transform={`translate(${round(planet.x)} ${round(planet.y)})`}
      role="button"
      tabIndex={0}
      aria-pressed={isTarget}
      aria-label={planetLabel(entry)}
      onClick={select}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => selection.onPreview(entry.id)}
      onMouseLeave={() => selection.onPreview(null)}
      style={{ '--planet': color }}
    >
      {label.leader && <line className="leader" x1={0} y1={0} x2={round(label.leader.x)} y2={round(label.leader.y)} />}
      <circle className="tap-area" r={R + TAP_MARGIN} />
      {!isLanded && <circle className="halo" r={R + 8} filter={`url(#${idPrefix}-blur)`} />}
      <ellipse className="ring" rx={R * RING.rx} ry={R * RING.ry} transform={RING.tilt} strokeDasharray={isLanded ? LANDED_DASHES.ring : undefined} />
      <Surface entry={entry} R={R} idPrefix={idPrefix} color={color} />
      <circle className="rim" r={R} strokeDasharray={isLanded ? LANDED_DASHES.rim : undefined} />
      <path className="ring" d={`M${R * 0.62} ${-R * 0.2} A${R * RING.rx} ${R * RING.ry} 0 0 1 ${-R * RING.rx * 0.97} ${R * 0.02}`} transform={RING.tilt} strokeDasharray={isLanded ? LANDED_DASHES.ring : undefined} />
      {isLanded && <Flag R={R} />}
      <circle className="lock" r={R + 10} strokeDasharray="10 8" />
      <text className="label">
        <tspan x={round(label.dx)} y={round(label.dy + 13)}>{planet.lines[0]}</tspan>
        <tspan className="label-status" x={round(label.dx)} y={round(label.dy + 29)}>{planet.lines[1]}</tspan>
      </text>
    </g>
  )
}

/** The sphere: the game's image on its own edge colour, shaded, inside an atmosphere that keeps dark images visible. */
function Surface({ entry, R, idPrefix, color }) {
  const src = entry.game.imageUrl ? imageUrl(entry.game.imageUrl) : null
  const backdrop = useUrlBackdrop(src)
  const clipId = `${idPrefix}-clip-${entry.id}`
  const airId = `${idPrefix}-air-${entry.id}`
  const { isLanded } = entry

  return (
    <>
      <clipPath id={clipId}><circle r={R} /></clipPath>
      <radialGradient id={airId}>
        <stop offset=".55" stopColor={color} stopOpacity="0" />
        <stop offset="1" stopColor={color} stopOpacity=".7" />
      </radialGradient>
      <g clipPath={`url(#${clipId})`} opacity={isLanded ? LANDED_TEXTURE_OPACITY : 1} filter={isLanded ? `url(#${idPrefix}-grey)` : undefined}>
        <rect x={-R} y={-R} width={2 * R} height={2 * R} fill={backdrop ?? FALLBACK_SURFACE} />
        {src && <image href={src} x={-R * 0.9} y={-R * 0.55} width={R * 1.8} height={R * 1.1} preserveAspectRatio="xMidYMid meet" />}
        <circle r={R} fill={`url(#${idPrefix}-shade)`} />
        <circle r={R} fill={`url(#${airId})`} />
      </g>
    </>
  )
}

function Flag({ R }) {
  return (
    <g className="flag-mast">
      <line className="flag-pole" x1={R * 0.5} y1={-R * 0.7} x2={R * 0.5} y2={-R - 26} />
      <path className="flag" d={`M${R * 0.5} ${-R - 26} h22 l-5 7 5 7 h-22z`} />
    </g>
  )
}

function classNames(base, stateClasses) {
  return [base, ...Object.keys(stateClasses).filter(name => stateClasses[name])].join(' ')
}

function planetLabel(entry) {
  const status = entry.isLanded
    ? `landed${entry.rank ? `, rank ${entry.rank.rank} of ${entry.rank.totalSubmissions}` : ''}`
    : 'not played'
  return `${entry.game.name}, ${status}, resets in ${Math.floor(entry.hoursLeft)} h ${Math.floor((entry.hoursLeft % 1) * 60)} min. Lock on target`
}
