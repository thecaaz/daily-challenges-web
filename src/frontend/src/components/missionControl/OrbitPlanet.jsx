import React from 'react'
import { round } from '../../utils/orbitGeometry'
import imageUrl from '../../utils/imageUrl'
import useUrlBackdrop from '../../hooks/useUrlBackdrop'

const LANDED_TEXTURE_OPACITY = 0.32
const FALLBACK_SURFACE = '#2b2e2f'

/**
 * A game as a planet: its image clipped to a shaded sphere with a ring,
 * glowing while still to play, a ghost with a planted flag once landed, a
 * dashed gold lock when selected, and a two-line label.
 */
export default function OrbitPlanet({ entry, planet, color, idPrefix, isSelected, onSelect }) {
  const backdrop = useUrlBackdrop(entry.game.imageUrl ? imageUrl(entry.game.imageUrl) : null)
  const { radius: R, isLanded } = planet
  const clipId = `${idPrefix}-clip-${entry.id}`
  const handleKeyDown = event => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onSelect(entry.id)
  }

  return (
    <g
      className={`planet${isLanded ? ' landed' : ''}${isSelected ? ' selected' : ''}`}
      transform={`translate(${round(planet.x)} ${round(planet.y)})`}
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={planetLabel(entry)}
      onClick={() => onSelect(entry.id)}
      onKeyDown={handleKeyDown}
      style={{ '--planet': color }}
    >
      {!isLanded && <circle className="halo" r={R + 8} filter={`url(#${idPrefix}-blur)`} />}
      <ellipse className="ring" rx={R * 1.55} ry={R * 0.42} transform="rotate(-16)" strokeDasharray={isLanded ? '4 5' : undefined} />
      <clipPath id={clipId}><circle r={R} /></clipPath>
      <g clipPath={`url(#${clipId})`} opacity={isLanded ? LANDED_TEXTURE_OPACITY : 1} filter={isLanded ? `url(#${idPrefix}-grey)` : undefined}>
        <rect x={-R} y={-R} width={2 * R} height={2 * R} fill={backdrop ?? FALLBACK_SURFACE} />
        {entry.game.imageUrl && (
          <image href={imageUrl(entry.game.imageUrl)} x={-R * 0.9} y={-R * 0.55} width={R * 1.8} height={R * 1.1} preserveAspectRatio="xMidYMid meet" />
        )}
        <circle r={R} fill={`url(#${idPrefix}-shade)`} />
      </g>
      <circle className="rim" r={R} strokeDasharray={isLanded ? '5 5' : undefined} />
      <path className="ring" d={`M${R * 0.62} ${-R * 0.2} A${R * 1.55} ${R * 0.42} 0 0 1 ${-R * 1.5} ${R * 0.02}`} transform="rotate(-16)" strokeDasharray={isLanded ? '4 5' : undefined} />
      {isLanded && <Flag R={R} />}
      <circle className="lock" r={R + 12} strokeDasharray="10 8" />
      <text className="label">
        <tspan x={round(planet.label.dx)} y={round(planet.label.dy + 13)}>{planet.lines[0]}</tspan>
        <tspan className="label-status" x={round(planet.label.dx)} y={round(planet.label.dy + 29)}>{planet.lines[1]}</tspan>
      </text>
    </g>
  )
}

function Flag({ R }) {
  return (
    <>
      <line className="flag-pole" x1={R * 0.5} y1={-R * 0.7} x2={R * 0.5} y2={-R - 26} />
      <path className="flag" d={`M${R * 0.5} ${-R - 26} h22 l-5 7 5 7 h-22z`} />
    </>
  )
}

function planetLabel(entry) {
  const status = entry.isLanded
    ? `landed${entry.rank ? `, rank ${entry.rank.rank} of ${entry.rank.totalSubmissions}` : ''}`
    : 'not played'
  return `${entry.game.name}, ${status}, resets in ${Math.floor(entry.hoursLeft)} h ${Math.floor((entry.hoursLeft % 1) * 60)} min. Lock on target`
}
