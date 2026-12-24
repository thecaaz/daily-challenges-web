import { describe, it, expect } from 'vitest'
import { buildDayTable, describeStanding } from '../utils/dayTable'
import { formatHoursLeft, formatTimeLeft, fractionOfWindow, scoringWindowOf, soonestResetFirst } from '../utils/scoringWindow'
import { buildMissionGames, defaultTargetOf, describeRule, landedOf, otherPendingOf, pendingFavoritesOf } from '../utils/missionGames'
import { ORBIT, PLANET_RADIUS, assignOrbits, planetRadius, pointAt, trailPath } from '../utils/orbitGeometry'
import { overlapArea, placeLabels } from '../utils/orbitLabels'
import { describeDuelToday } from '../utils/duelToday'

const HOUR_MS = 60 * 60 * 1000
const VIEWER_ID = 1

function aGame(id, name, { resetsInHours = 6, ...flags } = {}) {
  const end = new Date(Date.now() + resetsInHours * HOUR_MS)
  const start = new Date(end.getTime() - 24 * HOUR_MS)
  return {
    id, name, url: `https://${name.toLowerCase()}.example/`, imageUrl: null, rankingMode: 'highest',
    isFavorite: true, hasSubmittedForLatest: false, currentScoringDay: `day-${id}`,
    currentScoringDayUtcStart: start.toISOString(), currentScoringDayUtcEnd: end.toISOString(),
    ...flags,
  }
}

function aSubmission(id, userId, username, { hoursAgo = 2, score = null, scoreValue = null, rank = null } = {}) {
  return { id, userId, username, score, scoreValue, rank, createdAt: new Date(Date.now() - hoursAgo * HOUR_MS).toISOString() }
}

const rankedDay = {
  scoresHidden: false,
  items: [
    aSubmission(11, 2, 'Mira', { score: '47,022', scoreValue: 47022, rank: 1, hoursAgo: 3 }),
    aSubmission(12, VIEWER_ID, 'me', { score: '46,210', scoreValue: 46210, rank: 2, hoursAgo: 5 }),
    aSubmission(13, 40, 'nordlicht', { score: '43,120', scoreValue: 43120, rank: 3, hoursAgo: 1 }),
  ],
}

const hiddenDay = {
  scoresHidden: true,
  items: [aSubmission(21, 3, 'Felix', { hoursAgo: 4 }), aSubmission(22, 40, 'nordlicht', { hoursAgo: 1 })],
}

describe('dayTable', () => {
  const people = { viewerId: VIEWER_ID, friendIds: new Set([2, 3]) }

  it('orders ranked rows by rank and marks the viewer and friends', () => {
    const { rows, isRanked } = buildDayTable([...rankedDay.items].reverse(), people)

    expect(isRanked).toBe(true)
    expect(rows.map(row => [row.username, row.isViewer, row.isFriend])).toEqual([
      ['Mira', false, true], ['me', true, false], ['nordlicht', false, false],
    ])
  })

  it('orders unranked rows by when they were played', () => {
    const { rows, isRanked } = buildDayTable(hiddenDay.items, people)

    expect(isRanked).toBe(false)
    expect(rows.map(row => row.username)).toEqual(['Felix', 'nordlicht'])
  })

  it.each([
    ['nobody played', [], 'Nobody has played yet'],
    ['scores are hidden', hiddenDay.items, '2 players played so far'],
    ['the viewer trails', rankedDay.items, '812 behind Mira'],
    ['the viewer leads', [rankedDay.items[1], { ...rankedDay.items[0], rank: 2 }].map((item, index) => ({ ...item, rank: index + 1 })), '812 ahead of Mira'],
    ['the viewer has not played', [rankedDay.items[0]], 'Mira leads with 47,022'],
  ])('describes the standing when %s', (_, items, expected) => {
    expect(describeStanding(buildDayTable(items, people))).toBe(expected)
  })
})

describe('scoring window timing', () => {
  it('measures the scoring day and the time left', () => {
    const game = aGame(1, 'Any', { resetsInHours: 6 })
    const window = scoringWindowOf(game)

    expect(fractionOfWindow(window, new Date())).toBeCloseTo(0.75, 2)
    expect(formatTimeLeft(2 * HOUR_MS + 5 * 60 * 1000)).toBe('2h 05m')
    expect(formatTimeLeft(59 * 60 * 1000)).toBe('59m')
    expect(formatHoursLeft(2.9 * HOUR_MS)).toBe('2h')
    expect(formatHoursLeft(59 * 60 * 1000)).toBe('59m')
    expect(scoringWindowOf({})).toBeNull()
  })

  it('orders games by reset, those without a scoring window last', () => {
    const games = [aGame(1, 'Broken', { currentScoringDayUtcEnd: null }), aGame(2, 'Late', { resetsInHours: 9 }), aGame(3, 'Soon', { resetsInHours: 1 })]

    expect(soonestResetFirst(games).map(game => game.name)).toEqual(['Soon', 'Late', 'Broken'])
  })
})

describe('describeDuelToday', () => {
  const mira = { userId: 2, username: 'Mira' }
  const viewerRow = { userId: VIEWER_ID, isViewer: true, score: '150' }
  const miraRow = { userId: 2, isViewer: false, score: '137' }

  it.each([
    ['both played', [viewerRow, miraRow], '150 – 137'],
    ['only the viewer played', [viewerRow], 'waiting for Mira'],
    ['only the rival played', [{ ...miraRow, score: null }], 'Mira has played'],
    ['nobody played', [], 'nobody has played'],
  ])('when %s', (_, rows, expected) => {
    expect(describeDuelToday(mira, rows)).toBe(expected)
  })
})

describe('missionGames', () => {
  const today = {
    rankByGameId: new Map([[2, { gameId: 2, rank: 3, totalSubmissions: 7 }], [5, { gameId: 5, rank: 1, totalSubmissions: 4 }]]),
    playerCountByGameId: new Map([[1, 4], [4, 2]]),
  }
  const noActivity = { rankByGameId: new Map(), playerCountByGameId: new Map() }
  const games = [
    aGame(1, 'Late favourite', { resetsInHours: 9 }),
    aGame(2, 'Landed third', { hasSubmittedForLatest: true }),
    aGame(3, 'Soon favourite', { resetsInHours: 1 }),
    aGame(4, 'Active today', { isFavorite: false }),
    aGame(5, 'Landed first', { hasSubmittedForLatest: true, isFavorite: false }),
    aGame(6, 'No window', { currentScoringDayUtcEnd: null }),
    aGame(7, 'Nobody played', { isFavorite: false }),
  ]
  const namesOf = entries => entries.map(entry => entry.game.name)
  const missionGames = buildMissionGames(games, today, new Date())

  it('keeps favourites, played and active games, soonest reset first, with time left, rank and players', () => {
    expect(namesOf(missionGames)).toEqual(['Soon favourite', 'Landed third', 'Active today', 'Landed first', 'Late favourite'])
    const late = missionGames.at(-1)
    expect(late.hoursLeft).toBeCloseTo(9, 1)
    expect(late.playerCount).toBe(4)
    expect(missionGames[1].rank.rank).toBe(3)
  })

  it('shows every game to a player without favourites', () => {
    const unstarred = games.map(game => ({ ...game, isFavorite: false, hasSubmittedForLatest: false }))

    expect(buildMissionGames(unstarred, noActivity, new Date())).toHaveLength(6)
  })

  it('groups favourites to play by reset, other games, and landed games by rank', () => {
    expect(namesOf(pendingFavoritesOf(missionGames))).toEqual(['Soon favourite', 'Late favourite'])
    expect(namesOf(otherPendingOf(missionGames))).toEqual(['Active today'])
    expect(namesOf(landedOf(missionGames))).toEqual(['Landed first', 'Landed third'])
  })

  it('targets the favourite to play that resets first, then any game to play, then any game', () => {
    const others = missionGames.filter(entry => !entry.isFavorite || entry.isLanded)

    expect(defaultTargetOf(missionGames).game.name).toBe('Soon favourite')
    expect(defaultTargetOf(others).game.name).toBe('Active today')
    expect(defaultTargetOf(landedOf(missionGames)).isLanded).toBe(true)
    expect(defaultTargetOf([])).toBeNull()
  })

  it('describes the ranking rule', () => {
    expect(describeRule('lowest')).toBe('↓ Lower wins')
    expect(describeRule('highest')).toBe('↑ Higher wins')
  })
})

describe('orbitGeometry', () => {
  it('puts a planet as many hours clockwise from the gate as it has left', () => {
    const top = pointAt(100, 0)
    const threeOClock = pointAt(100, 6)

    expect(top.x).toBeCloseTo(ORBIT.center)
    expect(top.y).toBeCloseTo(ORBIT.center - 100)
    expect(threeOClock.x).toBeCloseTo(ORBIT.center + 100)
    expect(threeOClock.y).toBeCloseTo(ORBIT.center)
  })

  it('gives games that reset together every other orbit', () => {
    const orbits = assignOrbits([
      { id: 1, resetsAt: 100 }, { id: 2, resetsAt: 100 }, { id: 3, resetsAt: 100 }, { id: 4, resetsAt: 200 }, { id: 5, resetsAt: 300 },
    ])
    const sameReset = [1, 2, 3].map(id => orbits.get(id)).sort((a, b) => b - a)
    const gap = sameReset[0] - sameReset[1]

    expect(new Set(orbits.values()).size).toBe(5)
    expect(sameReset[0]).toBe(ORBIT.outerRadius)
    expect(gap).toBeGreaterThan(ORBIT.outerRadius - orbits.get(4))
    expect(sameReset[1] - sameReset[2]).toBe(gap)
  })

  it('draws the trail counter-clockwise back to the gate', () => {
    expect(trailPath(200, 6)).toMatch(/^M580 380 A200 200 0 0 0 380 180$/)
    expect(trailPath(200, 18)).toContain(' 0 1 0 ')
  })

  it('gives a game the same orbit all day long', () => {
    const resetHours = [22, 22, 22, 22, 23, 0, 7]
    const orbitsAt = hour => [...assignOrbits(resetHours.map((resetHour, id) => ({ id, resetsAt: nextReset(hour, resetHour) }))).entries()]

    expect(orbitsAt(15)).toEqual(orbitsAt(3))
  })
})

const DAY_HOURS = 24

/** Epoch ms of the next `resetHour` o'clock after `hour` o'clock on some day. */
function nextReset(hour, resetHour) {
  const hoursLeft = ((resetHour - hour) % DAY_HOURS + DAY_HOURS) % DAY_HOURS || DAY_HOURS
  return (20_000 * DAY_HOURS + hour + hoursLeft) * HOUR_MS
}

function planetsAt(hour, resetHours) {
  const games = resetHours.map((resetHour, id) => ({ id, resetsAt: nextReset(hour, resetHour) }))
  const orbits = assignOrbits(games)
  const points = games.map(game => pointAt(orbits.get(game.id), game.resetsAt / HOUR_MS - 20_000 * DAY_HOURS - hour))
  const radius = planetRadius(points)
  return points.map((point, id) => ({ id, ...point, radius, isLanded: id % 2 === 0, lines: ['MINECRAFTLE', 'T-21h 59m'] }))
}

describe('a crowded orbit map', () => {
  /** The real games' resets (UTC): most of them around midnight. */
  const RESET_HOURS = [22, 22, 22, 22, 23, 0, 7]
  const hours = Array.from({ length: DAY_HOURS }, (_, hour) => hour)

  it('never lets two planets touch, at any time of day', () => {
    hours.forEach(hour => {
      const planets = planetsAt(hour, RESET_HOURS)
      const closest = Math.min(...planets.flatMap((a, index) => planets.slice(index + 1).map(b => Math.hypot(a.x - b.x, a.y - b.y))))

      expect(closest).toBeGreaterThan(2 * planets[0].radius)
    })
  })

  it('keeps every name readable, at any time of day', () => {
    hours.forEach(hour => {
      const planets = planetsAt(hour, RESET_HOURS)
      const labels = placeLabels(planets)
      const boxes = planets.map(planet => ({ id: planet.id, x: planet.x + labels.get(planet.id).dx, y: planet.y + labels.get(planet.id).dy, w: 100, h: 34 }))
      const covered = boxes.flatMap((box, index) => boxes.slice(index + 1).map(other => overlapArea(box, other)))

      expect(Math.max(...covered)).toBeLessThan(1)
    })
  })

  it('draws a single planet at full size', () => {
    expect(planetRadius([pointAt(ORBIT.outerRadius, 5)])).toBe(PLANET_RADIUS.max)
  })
})
