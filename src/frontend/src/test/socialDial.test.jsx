import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const mockGet = vi.fn()
vi.mock('../api', () => ({
  default: { get: (...args) => mockGet(...args) },
  getApiRoot: () => '',
}))
vi.mock('../hooks/useAdapter', () => ({
  default: () => null,
  useHasAdapter: () => null,
}))
vi.mock('../hooks/useFavorite', () => ({
  default: (gameId, initial) => ({ isFavorite: Boolean(initial), toggle: vi.fn(), loading: false }),
}))

import SocialDialCard from '../components/dashboard/socialDial/SocialDialCard'
import { buildDayTable, describeStanding } from '../utils/dayTable'
import { selectDialGames, defaultDialGame } from '../utils/dialGames'
import { assignLanes, DIAL } from '../components/dashboard/socialDial/dialGeometry'
import { formatTimeLeft, fractionOfWindow, scoringWindowOf } from '../utils/scoringWindow'

const HOUR_MS = 60 * 60 * 1000
const VIEWER_ID = 1
const MIRA = { userId: 2, username: 'Mira', level: 9, streak: 3 }
const FELIX = { userId: 3, username: 'Felix', level: 4, streak: 0 }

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

const headToHead = opponent => ({
  userId: VIEWER_ID, opponentId: opponent.userId, opponentUsername: opponent.username,
  record: { wins: 7, losses: 4, meetings: 11 },
  currentRun: { winnerUserId: VIEWER_ID, winnerUsername: 'me', length: 2 },
  games: [{ gameId: 10, gameName: 'TimeGuessr', record: { wins: 3, losses: 1, meetings: 4 } }],
})

function serve(daysByGameId) {
  mockGet.mockImplementation(async (url) => {
    const submissions = /^\/submissions\/game\/(\d+)$/.exec(url)
    if (submissions) return { data: daysByGameId[submissions[1]] ?? { items: [], scoresHidden: false } }
    const opponent = /head-to-head\/(\d+)$/.exec(url)
    if (opponent) return { data: headToHead([MIRA, FELIX].find(friend => friend.userId === Number(opponent[1]))) }
    throw new Error(`unexpected ${url}`)
  })
}

function renderCard(games, { friends = [MIRA, FELIX], ranks = [] } = {}) {
  return render(
    <MemoryRouter>
      <SocialDialCard games={games} viewerId={VIEWER_ID} friends={friends} ranks={ranks} />
    </MemoryRouter>
  )
}

const timeGuessr = aGame(10, 'TimeGuessr', { hasSubmittedForLatest: true, resetsInHours: 2 })
const cutle = aGame(11, 'Cutle', { resetsInHours: 8 })

describe('SocialDialCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('opens on the favourite still to play and loads its scoring day', async () => {
    serve({ 11: hiddenDay })
    renderCard([timeGuessr, cutle])

    expect(screen.getByRole('tab', { name: /^Cutle, 7h 5\dm left$/ })).toHaveAttribute('aria-selected', 'true')
    await screen.findByText('Scores show once you submit')
    expect(mockGet).toHaveBeenCalledWith('/submissions/game/11', { params: { scoringDay: 'day-11', pageSize: 100 } })
  })

  it('before playing, hides the scores and invites the viewer to play', async () => {
    serve({ 11: hiddenDay })
    renderCard([cutle])

    const table = await screen.findByRole('list', { name: "Today's table for Cutle" })
    expect(within(table).getAllByText('hidden')).toHaveLength(2)
    expect(within(table).getByText('not played yet')).toBeInTheDocument()
    expect(within(table).getByText(/not a friend · played/)).toBeInTheDocument()
    expect(screen.getByText('players have played already')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Play Cutle' })).toHaveAttribute('href', 'https://cutle.example/')
  })

  it('after playing, ranks the table and shows where the viewer stands', async () => {
    serve({ 10: rankedDay })
    renderCard([timeGuessr], { ranks: [{ gameId: 10, rank: 2, totalSubmissions: 3 }] })

    const table = await screen.findByRole('list', { name: "Today's table for TimeGuessr" })
    const names = within(table).getAllByRole('listitem').map(row => row.textContent)
    expect(names[0]).toMatch(/^1.*Mira.*47,022$/)
    expect(names[1]).toMatch(/^2YouYou.*46,210$/)
    expect(within(table).getByRole('img', { name: 'Leader' })).toBeInTheDocument()
    expect(screen.getByText("You're #2 of 3")).toBeInTheDocument()
    expect(screen.getByText('812 behind Mira')).toBeInTheDocument()
    expect(screen.getByText(/of 3 today/)).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'TimeGuessr, played, rank 2 of 3' })).toBeInTheDocument()
  })

  it('places everyone on the dial with what they scored and when', async () => {
    serve({ 10: rankedDay })
    renderCard([timeGuessr])

    const dial = await screen.findByRole('group', { name: /TimeGuessr scoring day .* 3 players placed/ })
    await waitFor(() => expect(within(dial).getAllByRole('img')).toHaveLength(3))
    expect(within(dial).getByRole('img', { name: /^Mira: 47,022, #1 of 3, played \d\d:\d\d$/ })).toBeInTheDocument()
    expect(within(dial).getByRole('img', { name: /^You: 46,210, #2 of 3/ })).toBeInTheDocument()
  })

  it('loads the other game when its tab is picked', async () => {
    serve({ 10: rankedDay, 11: hiddenDay })
    renderCard([timeGuessr, cutle])
    await screen.findByText('Scores show once you submit')

    fireEvent.click(screen.getByRole('tab', { name: /^TimeGuessr/ }))

    expect(await screen.findByText("You're #2 of 3")).toBeInTheDocument()
    expect(mockGet).toHaveBeenCalledWith('/submissions/game/10', { params: { scoringDay: 'day-10', pageSize: 100 } })
  })

  it('compares with the best-placed friend and switches rival on request', async () => {
    serve({ 10: rankedDay })
    renderCard([timeGuessr])

    expect(await screen.findByRole('button', { name: 'Compare with Mira' })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('In TimeGuessr: 3–1 · You have won the last 2')).toBeInTheDocument()
    expect(screen.getByText('Today in TimeGuessr: 46,210 vs 47,022')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Compare with Felix' }))

    expect(await screen.findByText("Felix hasn't played TimeGuessr today")).toBeInTheDocument()
    expect(mockGet).toHaveBeenCalledWith('/users/1/head-to-head/3')
  })

  it('asks a viewer without friends to add one', async () => {
    serve({ 10: rankedDay })
    renderCard([timeGuessr], { friends: [] })

    expect(await screen.findByText('Add a friend to compare your record.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Find friends' })).toHaveAttribute('href', '/friends')
  })

  it('explains how to get a race when there are no games', () => {
    renderCard([])

    expect(screen.getByText('No races today yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse games' })).toHaveAttribute('href', '/games')
  })
})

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

describe('dial geometry and timing', () => {
  it('drops an avatar that would overlap to the inner lane', () => {
    const lanes = assignLanes([{ fraction: 0.5, size: 18 }, { fraction: 0.505, size: 18 }, { fraction: 0.8, size: 18 }])

    expect(lanes.map(lane => lane.laneRadius)).toEqual([DIAL.radius, DIAL.innerLaneRadius, DIAL.radius])
  })

  it('measures the scoring day and the time left', () => {
    const game = aGame(1, 'Any', { resetsInHours: 6 })
    const window = scoringWindowOf(game)

    expect(fractionOfWindow(window, new Date())).toBeCloseTo(0.75, 2)
    expect(formatTimeLeft(2 * HOUR_MS + 5 * 60 * 1000)).toBe('2h 05m')
    expect(formatTimeLeft(59 * 60 * 1000)).toBe('59m')
    expect(scoringWindowOf({})).toBeNull()
  })
})
