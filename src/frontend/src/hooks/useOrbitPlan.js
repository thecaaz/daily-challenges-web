import { useMemo } from 'react'
import { ORBIT, PLANET_RADIUS, assignOrbits, planetRadius, pointAt } from '../utils/orbitGeometry'
import { placeLabels } from '../utils/orbitLabels'

/**
 * Where every planet of the orbit map is right now: its orbit radius,
 * position, size and label spot. Recomputed when the games or the minute change.
 *
 * @param {object[]} missionGames - from buildMissionGames.
 * @returns {Map<number, { orbitRadius: number, x: number, y: number, radius: number, isLanded: boolean, label: { dx: number, dy: number, leader: object|null }, lines: string[] }>}
 */
export default function useOrbitPlan(missionGames) {
  return useMemo(() => {
    const orbits = assignOrbits(missionGames.map(entry => ({ id: entry.id, resetsAt: entry.window.end.getTime() })))
    const points = missionGames.map(entry => pointAt(orbits.get(entry.id), entry.hoursLeft))
    const radius = planetRadius(points)
    const planets = missionGames.map((entry, index) => ({
      id: entry.id,
      orbitRadius: orbits.get(entry.id),
      ...points[index],
      radius: entry.isLanded ? radius * PLANET_RADIUS.landedScale : radius,
      isLanded: entry.isLanded,
      lines: labelLines(entry),
    }))
    const labels = placeLabels(planets)
    return new Map(planets.map(planet => [planet.id, { ...planet, label: labels.get(planet.id) }]))
  }, [missionGames])
}

function labelLines(entry) {
  const status = entry.isLanded ? `LANDED${entry.rank ? ` #${entry.rank.rank}` : ''}` : `T-${hoursAndMinutes(entry.hoursLeft)}`
  return [entry.game.name.toUpperCase(), status]
}

function hoursAndMinutes(hours) {
  const totalMinutes = Math.floor(hours * 60)
  return `${Math.floor(totalMinutes / 60)}h ${String(totalMinutes % 60).padStart(2, '0')}m`
}

/** The ship's parking spot above the sun. */
export const SHIP_IDLE = Object.freeze({ x: ORBIT.center, y: ORBIT.center - ORBIT.shipIdleOffset, angle: 0 })
