import { useMemo } from 'react'
import { ORBIT, PLANET_RADIUS, assignOrbits, placeLabels, pointAt } from '../utils/orbitGeometry'

/**
 * Where every planet of the orbit map is right now: its orbit radius,
 * position, size and label spot. Recomputed when the games or the minute change.
 *
 * @param {object[]} missionGames - from buildMissionGames.
 * @returns {Map<number, { orbitRadius: number, x: number, y: number, radius: number, label: { dx: number, dy: number }, lines: string[] }>}
 */
export default function useOrbitPlan(missionGames) {
  return useMemo(() => {
    const orbits = assignOrbits(missionGames.map(entry => ({ id: entry.id, resetsAt: entry.window.end.getTime() })))
    const planets = missionGames.map(entry => {
      const orbitRadius = orbits.get(entry.id)
      const point = pointAt(orbitRadius, entry.hoursLeft)
      const radius = entry.isLanded ? PLANET_RADIUS.landed : PLANET_RADIUS.toPlay
      return { id: entry.id, orbitRadius, ...point, radius, isLanded: entry.isLanded, lines: labelLines(entry) }
    })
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
