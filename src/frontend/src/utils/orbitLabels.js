import { ORBIT, TICK_HOURS, pointAt } from './orbitGeometry'

const LABEL_HEIGHT = 34
const LABEL_CHAR_WIDTH = 8.7
const LABEL_PADDING = 4
const FLAG_HEIGHT = 26

/** Spots tried around a planet: this many directions at each of these distances from its edge. */
const DIRECTION_COUNT = 36
const DISTANCES = [6, 18, 34, 54, 80]
/** Labels are placed a few times over, so early ones can make room for later ones. */
const PLACEMENT_PASSES = 4
/** A label further out than this gets a line back to its planet. */
const LEADER_DISTANCE = 34

const OVERLAP_COST = 3
const TICK_OVERLAP_COST = 0.3
const DISTANCE_STEP_COST = 40
const ABOVE_OR_BELOW_COST = 25
const SUN_SIDE_COST = 15
const OFF_MAP_COST = 5000

const MAP_BOUNDS = Object.freeze({ left: -20, right: 780, top: -36, bottom: 796 })
const GATE_BOX = Object.freeze({ x: ORBIT.center - 70, y: -30, w: 140, h: 52, cost: OVERLAP_COST })
const SUN_BOX = Object.freeze({
  x: ORBIT.center - ORBIT.sunRadius - 4,
  y: ORBIT.center - ORBIT.shipIdleOffset - 20,
  w: 2 * (ORBIT.sunRadius + 4),
  h: ORBIT.shipIdleOffset + ORBIT.sunRadius + 24,
  cost: OVERLAP_COST,
})

/**
 * Where each planet's two-line label goes: the spot around the planet that
 * covers the least of everything else (sun, gate, planets, flags, other
 * labels), as near as possible and rather beside the planet than above or
 * below it, where it could be taken for a neighbour's.
 *
 * @param {{ id: number, x: number, y: number, radius: number, isLanded: boolean, lines: string[] }[]} planets
 * @returns {Map<number, { dx: number, dy: number, leader: { x: number, y: number }|null }>} the label's
 *   top-left relative to its planet, and where its line to the planet starts when it stands far away.
 */
export function placeLabels(planets) {
  const fixed = [SUN_BOX, GATE_BOX, ...TICK_HOURS.map(tickBox), ...planets.map(planetBox)]
  const boxes = new Map()
  for (let pass = 0; pass < PLACEMENT_PASSES; pass += 1) {
    toPlayFirst(planets).forEach(planet => {
      const otherLabels = [...boxes.values()].filter(box => box.planetId !== planet.id)
      boxes.set(planet.id, cheapestSpot(planet, [...fixed, ...otherLabels]))
    })
  }
  return new Map(planets.map(planet => [planet.id, relativeTo(planet, boxes.get(planet.id))]))
}

const toPlayFirst = planets => [...planets].sort((a, b) => Number(a.isLanded) - Number(b.isLanded))

function cheapestSpot(planet, obstacles) {
  const spots = spotsAround(planet).map(spot => ({ ...spot, total: spot.effort + coverCost(spot, obstacles) }))
  return spots.reduce((best, spot) => (spot.total < best.total ? spot : best))
}

function spotsAround(planet) {
  const width = Math.max(...planet.lines.map(line => line.length)) * LABEL_CHAR_WIDTH + LABEL_PADDING
  return DISTANCES.flatMap((distance, step) => Array.from({ length: DIRECTION_COUNT }, (_, index) => {
    const angle = (index / DIRECTION_COUNT) * 2 * Math.PI
    return { ...labelBox(planet, { angle, distance, width }), distance, effort: step * DISTANCE_STEP_COST + awkwardness(planet, angle) }
  }))
}

/** The label's box when its near edge is `distance` away from the planet in the direction of `angle`. */
function labelBox(planet, { angle, distance, width }) {
  const halfExtent = (Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * LABEL_HEIGHT) / 2
  const reach = planet.radius + distance + halfExtent
  return {
    planetId: planet.id,
    x: planet.x + Math.cos(angle) * reach - width / 2,
    y: planet.y + Math.sin(angle) * reach - LABEL_HEIGHT / 2,
    w: width,
    h: LABEL_HEIGHT,
    cost: OVERLAP_COST,
  }
}

function awkwardness(planet, angle) {
  const isRightOfSun = planet.x >= ORBIT.center
  const pointsRight = Math.cos(angle) > 0
  return Math.abs(Math.sin(angle)) * ABOVE_OR_BELOW_COST + (pointsRight === isRightOfSun ? 0 : SUN_SIDE_COST)
}

function coverCost(box, obstacles) {
  const covered = obstacles.reduce((sum, obstacle) => sum + (obstacle.planetId === box.planetId ? 0 : overlapArea(box, obstacle) * obstacle.cost), 0)
  return covered + (isOffMap(box) ? OFF_MAP_COST : 0)
}

function relativeTo(planet, box) {
  const label = { dx: box.x - planet.x, dy: box.y - planet.y }
  return { ...label, leader: box.distance >= LEADER_DISTANCE ? nearestEdgePoint(label, box) : null }
}

/** The point of the label's box closest to its planet (which is at 0, 0). */
function nearestEdgePoint({ dx, dy }, { w, h }) {
  return { x: clamp(0, dx, dx + w), y: clamp(0, dy, dy + h) }
}

function planetBox({ id, x, y, radius, isLanded }) {
  const flagHeight = isLanded ? FLAG_HEIGHT : 0
  return { planetId: id, x: x - radius, y: y - radius - flagHeight, w: 2 * radius, h: 2 * radius + flagHeight, cost: OVERLAP_COST }
}

function tickBox(hours) {
  const { x, y } = pointAt(ORBIT.tickRadius, hours)
  return { x: x - 22, y: y - 9, w: 44, h: 18, cost: TICK_OVERLAP_COST }
}

function isOffMap({ x, y, w, h }) {
  return x < MAP_BOUNDS.left || x + w > MAP_BOUNDS.right || y < MAP_BOUNDS.top || y + h > MAP_BOUNDS.bottom
}

/** How much of `a` lies on `b`. */
export function overlapArea(a, b) {
  const width = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
  const height = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
  return width * height
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
