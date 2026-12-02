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

export const PLANET_RADIUS = Object.freeze({ toPlay: 38, landed: 30 })
export const TICK_HOURS = [3, 6, 9, 12, 15, 18, 21]

const HOURS_PER_DAY = 24
const LABEL_HEIGHT = 34
const LABEL_CHAR_WIDTH = 8.7
const PLANET_LABEL_GAP = 10
const OFF_MAP_PENALTY = 5000
const LATER_CANDIDATE_PENALTY = 30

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
 * One orbit radius per game id. Games that reset at the same time would
 * stand at the same angle, so they get every other orbit (the biggest such
 * group first) and their planets never touch; the rest fill the gaps.
 *
 * @param {{ id: number, resetsAt: number }[]} games
 * @returns {Map<number, number>}
 */
export function assignOrbits(games) {
  const slots = alternatingSlots(games.length)
  const ordered = groupByReset(games).flat()
  const gap = games.length > 1
    ? Math.min(ORBIT.maxOrbitGap, (ORBIT.outerRadius - ORBIT.innerRadius) / (games.length - 1))
    : 0
  return new Map(ordered.map((game, index) => [game.id, ORBIT.outerRadius - slots[index] * gap]))
}

function groupByReset(games) {
  const groups = new Map()
  games.forEach(game => groups.set(game.resetsAt, [...(groups.get(game.resetsAt) ?? []), game]))
  return [...groups.values()].sort((a, b) => b.length - a.length || a[0].resetsAt - b[0].resetsAt)
}

function alternatingSlots(count) {
  const all = Array.from({ length: count }, (_, slot) => slot)
  return [...all.filter(slot => slot % 2 === 0), ...all.filter(slot => slot % 2 === 1)]
}

/**
 * Where each planet's two-line label goes: the first of a few spots around
 * the planet that overlaps the least with the sun, other planets and labels
 * already placed (and stays on the map). Landed planets are labelled last.
 *
 * @param {{ id: number, x: number, y: number, radius: number, isLanded: boolean, lines: string[] }[]} planets
 * @returns {Map<number, { dx: number, dy: number }>} the label's top-left, relative to its planet.
 */
export function placeLabels(planets) {
  const obstacles = planets.map(planet => ({ ...planetBox(planet), ownerId: planet.id }))
  obstacles.push(sunBox())
  const order = [...planets].sort((a, b) => Number(a.isLanded) - Number(b.isLanded))
  const offsets = new Map()
  order.forEach(planet => {
    const best = bestLabelBox(planet, obstacles)
    obstacles.push(best)
    offsets.set(planet.id, { dx: best.x - planet.x, dy: best.y - planet.y })
  })
  return offsets
}

function bestLabelBox(planet, obstacles) {
  const width = Math.max(...planet.lines.map(line => line.length)) * LABEL_CHAR_WIDTH + 4
  const candidates = labelCandidates(planet, width)
  const scored = candidates.map((box, index) => ({ box, score: labelScore(box, planet.id, obstacles) + index * LATER_CANDIDATE_PENALTY }))
  return scored.reduce((best, candidate) => (candidate.score < best.score ? candidate : best)).box
}

function labelCandidates(planet, width) {
  const gap = planet.radius + PLANET_LABEL_GAP
  const isRightSide = planet.x >= ORBIT.center
  const outside = isRightSide ? planet.x + gap : planet.x - gap - width
  const inside = isRightSide ? planet.x - gap - width : planet.x + gap
  const diagonal = isRightSide ? planet.x + gap * 0.75 : planet.x - gap * 0.75 - width
  return [
    { x: outside, y: planet.y - LABEL_HEIGHT / 2 },
    { x: inside, y: planet.y - LABEL_HEIGHT / 2 },
    { x: planet.x - width / 2, y: planet.y + gap },
    { x: planet.x - width / 2, y: planet.y - gap - LABEL_HEIGHT - 24 },
    { x: diagonal, y: planet.y + gap * 0.6 },
    { x: diagonal, y: planet.y - gap * 0.6 - LABEL_HEIGHT },
  ].map(spot => ({ ...spot, w: width, h: LABEL_HEIGHT }))
}

function labelScore(box, ownerId, obstacles) {
  const overlap = obstacles.reduce((sum, obstacle) => sum + (obstacle.ownerId === ownerId ? 0 : overlapArea(box, obstacle)), 0)
  const isOffMap = box.x < -20 || box.x + box.w > 780
  return overlap + (isOffMap ? OFF_MAP_PENALTY : 0)
}

function planetBox({ x, y, radius }) {
  return { x: x - radius - 4, y: y - radius - 30, w: 2 * radius + 8, h: 2 * radius + 34 }
}

function sunBox() {
  const size = 2 * (ORBIT.sunRadius + 4)
  return { x: ORBIT.center - size / 2, y: ORBIT.center - size / 2, w: size, h: size }
}

function overlapArea(a, b) {
  const width = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
  const height = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
  return width * height
}

export const round = value => Math.round(value * 10) / 10
