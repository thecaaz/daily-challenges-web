/**
 * Geometry of the orbit map, in an 800-unit box centred on the sun. Every
 * game is a planet on its own orbit; it sits as many "hours" clockwise from
 * the reset gate at the top as it has left before its reset, so the planet
 * closest to the gate (counter-clockwise) resets next.
 */
export const ORBIT = Object.freeze({
  center: 380,
  outerRadius: 340,
  innerRadius: 130,
  maxOrbitGap: 61,
  tickRadius: 368,
  viewBox: '-20 -36 800 832',
  sunRadius: 46,
  shipIdleOffset: 70,
})

export const PLANET_RADIUS = Object.freeze({ max: 38, min: 16, landedScale: 0.8 })
export const TICK_HOURS = [3, 6, 9, 12, 15, 18, 21]

const HOURS_PER_DAY = 24
const MS_PER_HOUR = 60 * 60 * 1000
const MS_PER_DAY = HOURS_PER_DAY * MS_PER_HOUR
const PLANET_CLEARANCE = 4
/** High, so the closest pair decides how crowded an arrangement is. */
const CROWDING_POWER = 8
/** Ignores rounding noise, so the search for a better arrangement always ends. */
const WORTHWHILE_IMPROVEMENT = 0.999

/** The point `hours` clockwise from the gate on a circle of `radius`. */
export function pointAt(radius, hours) {
  const angle = (hours / HOURS_PER_DAY) * 2 * Math.PI - Math.PI / 2
  return { x: ORBIT.center + radius * Math.cos(angle), y: ORBIT.center + radius * Math.sin(angle) }
}

/** The arc a planet still has to travel to the gate, drawn behind it as its trail. */
export function trailPath(radius, hours) {
  const from = pointAt(radius, hours)
  const gate = pointAt(radius, 0.0001)
  const largeArc = hours > HOURS_PER_DAY / 2 ? 1 : 0
  return `M${round(from.x)} ${round(from.y)} A${radius} ${radius} 0 ${largeArc} 0 ${round(gate.x)} ${round(gate.y)}`
}

/**
 * One orbit radius per game id, chosen so the planets keep as far apart as
 * possible. Games that reset together stand on one line to the sun, so they
 * start on every other orbit; then planets swap orbits while that makes the
 * map less crowded. Planets all move at the same speed, so the result depends
 * only on the times of day and stays the same around the clock.
 *
 * @param {{ id: number, resetsAt: number }[]} games
 * @returns {Map<number, number>}
 */
export function assignOrbits(games) {
  const radii = orbitRadii(games.length)
  const slots = alternatingSlots(games.length)
  const planets = biggestResetGroupFirst(games)
    .map((game, index) => ({ id: game.id, hours: timeOfDay(game) / MS_PER_HOUR, radius: radii[slots[index]] }))
  return new Map(spreadOut(planets).map(planet => [planet.id, planet.radius]))
}

/** The biggest planet size at which no two of the `points` touch, within the map's limits. */
export function planetRadius(points) {
  const closest = Math.min(Infinity, ...pairsOf(points).map(([a, b]) => distanceBetween(a, b)))
  return Math.max(PLANET_RADIUS.min, Math.min(PLANET_RADIUS.max, closest / 2 - PLANET_CLEARANCE))
}

const timeOfDay = game => game.resetsAt % MS_PER_DAY

function orbitRadii(count) {
  const gap = count > 1 ? Math.min(ORBIT.maxOrbitGap, (ORBIT.outerRadius - ORBIT.innerRadius) / (count - 1)) : 0
  return Array.from({ length: count }, (_, slot) => ORBIT.outerRadius - slot * gap)
}

function biggestResetGroupFirst(games) {
  const groupSize = game => games.filter(other => timeOfDay(other) === timeOfDay(game)).length
  return [...games].sort((a, b) => groupSize(b) - groupSize(a) || timeOfDay(a) - timeOfDay(b) || a.id - b.id)
}

function alternatingSlots(count) {
  const all = Array.from({ length: count }, (_, slot) => slot)
  return [...all.filter(slot => slot % 2 === 0), ...all.filter(slot => slot % 2 === 1)]
}

function spreadOut(planets) {
  const limit = crowdingOf(planets) * WORTHWHILE_IMPROVEMENT
  const roomier = pairsOf(planets)
    .map(pair => withSwappedOrbits(planets, pair))
    .find(arrangement => crowdingOf(arrangement) < limit)
  return roomier ? spreadOut(roomier) : planets
}

function withSwappedOrbits(planets, [first, second]) {
  return planets.map(planet => {
    if (planet === first) return { ...planet, radius: second.radius }
    if (planet === second) return { ...planet, radius: first.radius }
    return planet
  })
}

function crowdingOf(planets) {
  const points = planets.map(planet => pointAt(planet.radius, planet.hours))
  return pairsOf(points).reduce((sum, [a, b]) => sum + distanceBetween(a, b) ** -CROWDING_POWER, 0)
}

const pairsOf = items => items.flatMap((item, index) => items.slice(index + 1).map(other => [item, other]))
const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

export const round = value => Math.round(value * 10) / 10
