import { describe, it, expect } from 'vitest'
import { buildDayTable, describeStanding } from '../utils/dayTable'
import { selectDialGames, defaultDialGame } from '../utils/dialGames'
import { formatTimeLeft, fractionOfWindow, scoringWindowOf } from '../utils/scoringWindow'
import { buildMissionGames, describeRule, landedOf, otherPendingOf, pendingFavoritesOf } from '../utils/missionGames'
import { ORBIT, assignOrbits, placeLabels, pointAt, trailPath } from '../utils/orbitGeometry'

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

describe('dialGames', () => {
  it('keeps favourites, played and active games, soonest reset first', () => {
    const games = [
      aGame(1, 'Late', { resetsInHours: 20 }),
      aGame(2, 'Skipped', { isFavorite: false, resetsInHours: 1 }),
      aGame(3, 'Active', { isFavorite: false, resetsInHours: 4 }),
      aGame(4, 'Broken', { currentScoringDayUtcEnd: null }),
    ]

    expect(selectDialGames(games, new Set([3])).map(game => game.name)).toEqual(['Active', 'Late'])
  })

  it('starts on the first favourite still to play', () => {
    const played = aGame(1, 'Played', { hasSubmittedForLatest: true })
    const pending = aGame(2, 'Pending')

    expect(defaultDialGame([played, pending])).toBe(pending)
    expect(defaultDialGame([played])).toBe(played)
    expect(defaultDialGame([])).toBeNull()
  })
})

describe('scoring window timing', () => {
  it('measures the scoring day and the time left', () => {
    const game = aGame(1, 'Any', { resetsInHours: 6 })
    const window = scoringWindowOf(game)

    expect(fractionOfWindow(window, new Date())).toBeCloseTo(0.75, 2)
    expect(formatTimeLeft(2 * HOUR_MS + 5 * 60 * 1000)).toBe('2h 05m')
    expect(formatTimeLeft(59 * 60 * 1000)).toBe('59m')
    expect(scoringWindowOf({})).toBeNull()
  })
})

describe('missionGames', () => {
  const today = {
    rankByGameId: new Map([[2, { gameId: 2, rank: 3, totalSubmissions: 7 }], [5, { gameId: 5, rank: 1, totalSubmissions: 4 }]]),
    playerCountByGameId: new Map([[1, 4]]),
  }
  const games = [
    aGame(1, 'Late favourite', { resetsInHours: 9 }),
    aGame(2, 'Landed third', { hasSubmittedForLatest: true }),
    aGame(3, 'Soon favourite', { resetsInHours: 1 }),
    aGame(4, 'Not a favourite', { isFavorite: false }),
    aGame(5, 'Landed first', { hasSubmittedForLatest: true, isFavorite: false }),
    aGame(6, 'No window', { currentScoringDayUtcEnd: null }),
  ]
  const missionGames = buildMissionGames(games, today, new Date())

  it('drops games without a scoring window and adds time left, rank and players', () => {
    expect(missionGames.map(entry => entry.id)).toEqual([1, 2, 3, 4, 5])
    const first = missionGames[0]
    expect(first.hoursLeft).toBeCloseTo(9, 1)
    expect(first.playerCount).toBe(4)
    expect(missionGames[1].rank.rank).toBe(3)
  })

  it('groups favourites to play by reset, other games, and landed games by rank', () => {
    expect(pendingFavoritesOf(missionGames).map(entry => entry.game.name)).toEqual(['Soon favourite', 'Late favourite'])
    expect(otherPendingOf(missionGames).map(entry => entry.game.name)).toEqual(['Not a favourite'])
    expect(landedOf(missionGames).map(entry => entry.game.name)).toEqual(['Landed first', 'Landed third'])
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

  it('places labels where they do not cover the other planet', () => {
    const planets = [
      { id: 1, x: 600, y: 380, radius: 38, isLanded: false, lines: ['CUTLE', 'T-5h 00m'] },
      { id: 2, x: 690, y: 380, radius: 38, isLanded: false, lines: ['MAPTAP', 'T-5h 00m'] },
    ]
    const labels = placeLabels(planets)
    const first = labels.get(1)

    expect(first.dx).toBeLessThan(0)
  })
})
