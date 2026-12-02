/**
 * Geometry of the social dial: a 24-hour ring in a 400×400 box, reset at
 * the top, time running clockwise. Players sit on the ring at the time they
 * played; when avatars would overlap, later ones drop to an inner lane.
 */
export const DIAL = Object.freeze({
  center: 200,
  radius: 150,
  ringWidth: 24,
  innerLaneRadius: 104,
  viewBox: '-14 -14 428 428',
})

const FULL_TURN = 2 * Math.PI
const QUARTER_TURN = Math.PI / 2
const MIN_AVATAR_GAP = 4

/** The point at `fraction` (0–1) of the day on a circle of `radius`. */
export function pointAt(radius, fraction) {
  const angle = fraction * FULL_TURN - QUARTER_TURN
  return { x: DIAL.center + radius * Math.cos(angle), y: DIAL.center + radius * Math.sin(angle) }
}

/** SVG path of the arc from the reset (top) clockwise to `fraction` of the day. */
export function arcPath(radius, fraction) {
  const end = pointAt(radius, Math.min(fraction, 0.9995))
  const largeArc = fraction > 0.5 ? 1 : 0
  return `M${DIAL.center} ${DIAL.center - radius} A${radius} ${radius} 0 ${largeArc} 1 ${round(end.x)} ${round(end.y)}`
}

/** Degrees to turn a shape at `fraction` of the day so it points away from the centre. */
export const outwardDegrees = fraction => fraction * 360

export const round = value => Math.round(value * 10) / 10

/**
 * Puts each marker on the outer lane unless it would overlap one already
 * there, then on whichever lane leaves the widest gap.
 *
 * @param {{ fraction: number, size: number }[]} markers - ordered by fraction; `size` is the radius.
 * @returns {{ laneRadius: number, isInner: boolean }[]} one entry per marker, same order.
 */
export function assignLanes(markers) {
  const lanes = [DIAL.radius, DIAL.innerLaneRadius]
  const placedPerLane = lanes.map(() => [])
  return markers.map(marker => {
    const gaps = lanes.map((laneRadius, lane) => smallestGap(marker, placedPerLane[lane], laneRadius))
    const lane = gaps[0] >= MIN_AVATAR_GAP ? 0 : indexOfLargest(gaps)
    placedPerLane[lane].push(marker)
    return { laneRadius: lanes[lane], isInner: lane > 0 }
  })
}

function smallestGap(marker, placed, laneRadius) {
  const circumference = FULL_TURN * laneRadius
  return placed.reduce((smallest, other) => {
    const distance = Math.abs(other.fraction - marker.fraction) * circumference
    return Math.min(smallest, distance - other.size - marker.size)
  }, Infinity)
}

function indexOfLargest(values) {
  return values.reduce((best, value, index) => (value > values[best] ? index : best), 0)
}
