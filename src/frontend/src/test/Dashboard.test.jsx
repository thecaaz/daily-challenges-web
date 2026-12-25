import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent, act, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const mockAuthValue = { user: { id: 1, username: 'me' }, loading: false, fetchMe: vi.fn() }
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockAuthValue,
}))

const mockGet = vi.fn()
vi.mock('../api', () => ({
  default: { get: (...a) => mockGet(...a) },
  getApiRoot: () => '',
}))

let mockFavorites
vi.mock('../hooks/usePlayableFavorites', () => ({
  default: () => mockFavorites,
}))
vi.mock('../hooks/useAdapter', () => ({
  default: () => null,
  useHasAdapter: () => null,
}))
vi.mock('../hooks/useFavorite', () => ({
  default: (gameId, initial) => ({ isFavorite: Boolean(initial), toggle: vi.fn(), loading: false }),
}))

import Dashboard from '../pages/Dashboard'
// The page loads its console lazily; importing it here keeps the first test from waiting for the compile.
import '../components/missionControl/MissionConsole'

const HOUR_MS = 60 * 60 * 1000

const NO_FAVORITES = {
  total: 0, submittedCount: 0, pendingGames: [], playable: [], playableCount: 0,
  loading: false, checkingPlayable: false, error: false, reload: () => {},
}

function aGame(id, name, { resetsInHours = 5, ...flags } = {}) {
  const end = new Date(Date.now() + resetsInHours * HOUR_MS)
  const start = new Date(end.getTime() - 24 * HOUR_MS)
  return {
    id, name, url: `https://${name.toLowerCase()}.example/`, imageUrl: null, rankingMode: 'highest',
    isFavorite: true, hasSubmittedForLatest: false, currentScoringDay: '2026-12-02',
    currentScoringDayUtcStart: start.toISOString(), currentScoringDayUtcEnd: end.toISOString(),
    ...flags,
  }
}

const cutle = aGame(4, 'Cutle', { resetsInHours: 2 })
const mapTap = aGame(5, 'MapTap', { resetsInHours: 9 })
const loldle = aGame(9, 'Loldle', { hasSubmittedForLatest: true, rankingMode: 'lowest' })
const wordle = aGame(3, 'Wordle', { isFavorite: false, resetsInHours: 7 })
const allGames = [cutle, mapTap, loldle, wordle]

const dashboard = {
  recentGames: [
    { game: wordle, todayCount: 2 },
    { game: loldle, todayCount: 3 },
  ],
  friendActivity: [{ gameId: 3, gameName: 'Wordle', isFavorite: false, recentSubmissions: [{ userId: 9, username: 'pal', submittedAt: new Date(Date.now() - 2 * HOUR_MS).toISOString() }] }],
  friends: [{ userId: 9, username: 'pal', level: 4, streak: 2, lastSubmissionAt: new Date(Date.now() - 10 * 60 * 1000).toISOString() }],
  xpEarnedToday: 25,
  userTodayRanks: [{ gameId: 9, gameName: 'Loldle', rank: 1, totalSubmissions: 3, score: '2' }],
  activeGameCount: 12,
  submissionCountToday: 40,
}

const palRecord = {
  opponentUsername: 'pal',
  record: { wins: 5, losses: 3, meetings: 8 },
  currentRun: { winnerUserId: 9, winnerUsername: 'pal', length: 2 },
  games: [{ gameId: 4, gameName: 'Cutle', record: { wins: 4, losses: 1, meetings: 5 } }],
}

const palOnCutle = {
  scoresHidden: true,
  items: [{ id: 70, userId: 9, username: 'pal', score: null, rank: null, createdAt: new Date(Date.now() - HOUR_MS).toISOString() }],
}

function serve({ dashboardData = dashboard, games = allGames, days = { 4: palOnCutle }, headToHead = palRecord } = {}) {
  mockGet.mockImplementation(async url => {
    if (url === '/games') return { data: games }
    if (url.includes('/head-to-head/')) return { data: headToHead }
    const day = /^\/submissions\/game\/(\d+)$/.exec(url)
    if (day) return { data: days[day[1]] ?? { items: [], scoresHidden: false } }
    return { data: dashboardData }
  })
}

function renderPage() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard/play" element={<div>Favourites player</div>} />
      </Routes>
    </MemoryRouter>
  )
}

const panel = name => screen.getByRole('region', { name })

function statValue(label) {
  return within(panel("Today's stats")).getByText(label).nextSibling.textContent
}

describe('Mission Control dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    window.sessionStorage.clear()
    mockFavorites = NO_FAVORITES
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the server totals, friend count, friend activity and XP in the telemetry strip', async () => {
    serve()
    renderPage()

    await screen.findByRole('region', { name: "Today's stats" })
    expect(statValue('Active today')).toBe('12')
    expect(statValue('Submissions today')).toBe('40')
    expect(statValue('Friends')).toBe('1')
    expect(statValue('Friend activity')).toBe('1 game')
    expect(statValue('XP earned today')).toBe('+25')
  })

  it('falls back to counting the lists when the server sends no totals', async () => {
    serve({ dashboardData: { ...dashboard, activeGameCount: undefined, submissionCountToday: undefined } })
    renderPage()

    await screen.findByRole('region', { name: "Today's stats" })
    expect(statValue('Active today')).toBe('2')
    expect(statValue('Submissions today')).toBe('5')
  })

  it('lists favourites still to play by reset, other games and landed games on the countdown board', async () => {
    serve()
    renderPage()

    const board = await screen.findByRole('region', { name: 'Countdown board' })
    const names = within(board).getAllByRole('link').filter(link => link.getAttribute('href').startsWith('/games/')).map(link => link.textContent)
    expect(names).toEqual(['Cutle', 'MapTap', 'Wordle', 'Loldle'])
    expect(within(board).getAllByText(/^0[0-9]:\d\d:\d\d$/)).toHaveLength(3)
    expect(within(board).getByText('#1 / 3')).toBeInTheDocument()
    expect(within(board).getByText(/^reopens in \d+h \d\dm$/)).toBeInTheDocument()
  })

  it('locks the map on the favourite that resets first and shows who of the friends played it', async () => {
    serve()
    renderPage()

    const map = await screen.findByRole('region', { name: 'Orbit map' })
    expect(await within(map).findByRole('button', { name: /^Cutle, not played/ })).toHaveAttribute('aria-pressed', 'true')
    expect(within(map).getByText('Target lock')).toBeInTheDocument()
    expect(await within(map).findByText(/^pal/)).toHaveTextContent('pal · 1h ago')
    expect(mockGet).toHaveBeenCalledWith('/submissions/game/4', { params: { scoringDay: '2026-12-02', pageSize: 100 } })
  })

  it('locks on another game when its planet or its board row is picked', async () => {
    serve()
    renderPage()
    const map = await screen.findByRole('region', { name: 'Orbit map' })

    fireEvent.click(await within(map).findByRole('button', { name: /^Loldle, landed, rank 1 of 3/ }))

    expect(within(map).getByRole('button', { name: /^Loldle/ })).toHaveAttribute('aria-pressed', 'true')
    expect(within(map).getByText('Your rank')).toBeInTheDocument()
    expect(within(map).getByText('No friends on this planet yet today.')).toBeInTheDocument()

    fireEvent.click(within(panel('Countdown board')).getByText('MapTap').closest('li'))

    await waitFor(() => expect(within(map).getByRole('button', { name: /^MapTap/ })).toHaveAttribute('aria-pressed', 'true'))
  })

  it('queues the playable favourites and marks the others as manual in the launch sequence', async () => {
    mockFavorites = { ...NO_FAVORITES, playable: [cutle], playableCount: 1 }
    serve()
    renderPage()

    const launch = await screen.findByRole('region', { name: 'Launch sequence' })
    expect(within(launch).getByText('01')).toBeInTheDocument()
    expect(within(launch).getByText('manual · new tab')).toBeInTheDocument()
    expect(within(launch).getByRole('img', { name: '1 of 3 favorites landed' })).toBeInTheDocument()
    expect(within(launch).getByRole('button', { name: 'Launch the favorites player, Play (1)' })).toBeEnabled()
  })

  it('opens the favourites player when launched (straight away with reduced motion)', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
    mockFavorites = { ...NO_FAVORITES, playable: [cutle], playableCount: 1 }
    serve()
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Launch the favorites player, Play (1)' }))

    expect(await screen.findByText('Favourites player')).toBeInTheDocument()
  })

  it('brings the map into view for the countdown, and skips the rest when launched again', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {})
    mockFavorites = { ...NO_FAVORITES, playable: [cutle], playableCount: 1 }
    serve()
    renderPage()
    const launchButton = await screen.findByRole('button', { name: 'Launch the favorites player, Play (1)' })

    fireEvent.click(launchButton)

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(within(panel('Orbit map')).getByText('3')).toBeInTheDocument()
    expect(launchButton).toHaveTextContent('Skip countdown')

    fireEvent.click(launchButton)

    expect(await screen.findByText('Favourites player')).toBeInTheDocument()
    scrollIntoView.mockRestore()
  })

  it('disables Launch while the extension is still being asked', async () => {
    mockFavorites = { ...NO_FAVORITES, checkingPlayable: true }
    serve()
    renderPage()

    expect(await screen.findByRole('button', { name: 'Launch the favorites player, Play (…)' })).toBeDisabled()
  })

  it('offers the next favourite to open by hand when none can be played in the app', async () => {
    serve()
    renderPage()

    const launch = await screen.findByRole('region', { name: 'Launch sequence' })
    expect(within(launch).getByRole('link', { name: 'Open Cutle in a new tab' })).toHaveAttribute('href', cutle.url)
    expect(within(launch).getByRole('link', { name: 'Submit Cutle score' })).toHaveAttribute('href', '/submit/4')
  })

  it('wraps the day up once every favourite has landed', async () => {
    serve({ games: [loldle, wordle] })
    renderPage()

    const launch = await screen.findByRole('region', { name: 'Launch sequence' })
    expect(within(launch).getByText('Mission complete')).toBeInTheDocument()
    expect(within(launch).getByText('Every favorite has landed, +25 XP today.')).toBeInTheDocument()
    expect(within(launch).getByText(/^Loldle in \d+h \d\dm$/)).toBeInTheDocument()
  })

  it('helps a player without favourites to pick some, with every game on the map', async () => {
    serve({ dashboardData: {}, games: allGames.map(game => ({ ...game, isFavorite: false, hasSubmittedForLatest: false })) })
    renderPage()

    const launch = await screen.findByRole('region', { name: 'Launch sequence' })
    expect(within(launch).getByRole('link', { name: 'Choose your games' })).toHaveAttribute('href', '/games')
    expect(within(panel('Countdown board')).getByText('No favorites yet. Star a game to add it to your mission.')).toBeInTheDocument()
    expect(within(panel('Orbit map')).getAllByRole('button', { name: /Lock on target$/ })).toHaveLength(4)
  })

  it('shows the record against a friend, overall, in the targeted game and today', async () => {
    serve()
    renderPage()

    const duel = await screen.findByRole('region', { name: 'Head-to-head' })
    expect(await within(duel).findByRole('img', { name: 'You against pal: 5 wins, 3 losses' })).toBeInTheDocument()
    expect(within(duel).getByText('In Cutle').nextSibling).toHaveTextContent('4–1')
    expect(within(duel).getByText('Form').nextSibling).toHaveTextContent('pal has won the last 2')
    expect(await within(duel).findByText('pal has played')).toBeInTheDocument()
    expect(within(duel).getByRole('link', { name: "Full record on pal's profile" })).toHaveAttribute('href', '/users/9')
    expect(mockGet).toHaveBeenCalledWith('/users/1/head-to-head/9')
  })

  it('compares with the friend who played last until another one is picked, and remembers the pick', async () => {
    const mira = { userId: 12, username: 'mira', level: 9, streak: 0, lastSubmissionAt: new Date(Date.now() - HOUR_MS).toISOString() }
    serve({ dashboardData: { ...dashboard, friends: [mira, ...dashboard.friends] } })
    const { unmount } = renderPage()
    const duel = await screen.findByRole('region', { name: 'Head-to-head' })
    expect(within(duel).getByRole('button', { name: 'Compare with pal' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(within(duel).getByRole('button', { name: 'Compare with mira' }))
    await waitFor(() => expect(mockGet).toHaveBeenCalledWith('/users/1/head-to-head/12'))
    unmount()
    renderPage()

    expect(await screen.findByRole('button', { name: 'Compare with mira' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('invites to add friends when there is nobody to compare with', async () => {
    serve({ dashboardData: { ...dashboard, friends: [] } })
    renderPage()

    const duel = await screen.findByRole('region', { name: 'Head-to-head' })
    expect(within(duel).getByRole('link', { name: 'Find friends' })).toHaveAttribute('href', '/friends')
  })

  it('links a game to play to its submit page from the target lock, but not a landed one', async () => {
    serve()
    renderPage()
    const map = await screen.findByRole('region', { name: 'Orbit map' })
    expect(within(map).getByRole('link', { name: 'Submit score' })).toHaveAttribute('href', '/submit/4')

    fireEvent.click(within(map).getByRole('button', { name: /^Loldle, landed/ }))

    expect(within(map).queryByRole('link', { name: 'Submit score' })).not.toBeInTheDocument()
  })

  it('puts the logs behind tabs on phones', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
    serve()
    renderPage()

    const ranks = await screen.findByRole('region', { name: 'Your ranks today' })
    expect(ranks).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Comms' }))

    expect(screen.getByRole('region', { name: "Comms · Friends' activity" })).toBeInTheDocument()
    expect(ranks).not.toBeInTheDocument()
  })

  it('names the page and the browser tab', async () => {
    serve()
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Mission Control' })).toBeInTheDocument()
    expect(document.title).toBe('Mission Control · Daily Challenges')
  })

  it('lists the crew, your ranks, friends\' activity and the active games', async () => {
    serve()
    renderPage()

    const crew = await screen.findByRole('region', { name: 'Crew · Friends' })
    expect(within(crew).getByRole('link', { name: 'pal' })).toHaveAttribute('href', '/users/9')
    expect(within(crew).getByRole('link', { name: 'Manage' })).toHaveAttribute('href', '/friends')
    expect(within(panel('Your ranks today')).getByText('#1 / 3')).toBeInTheDocument()
    expect(within(panel("Comms · Friends' activity")).getByText('PAL')).toBeInTheDocument()
    expect(within(panel('Traffic · Active today')).getByText(/^2 players today · T-/)).toBeInTheDocument()
  })

  it('shows the empty texts when there is nothing yet', async () => {
    serve({ dashboardData: {}, games: [] })
    renderPage()

    expect(await screen.findByText('No games have submissions today yet.')).toBeInTheDocument()
    expect(screen.getByText('No friend activity in the last 7 days.')).toBeInTheDocument()
    expect(screen.getByText('No landings yet.')).toBeInTheDocument()
    expect(screen.getByText('No friends yet. Add some!')).toBeInTheDocument()
    expect(screen.getByText('Plan your mission')).toBeInTheDocument()
    expect(screen.getByText('No games to put on the map yet.')).toBeInTheDocument()
  })

  it('shows an error with Retry when the dashboard fails to load', async () => {
    serve()
    mockGet.mockImplementationOnce(async () => { throw new Error('boom') })
    renderPage()

    expect(await screen.findByText('Could not load the dashboard.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('region', { name: "Today's stats" })).toBeInTheDocument()
  })

  it('reloads the games once a favourite change is confirmed', async () => {
    serve()
    renderPage()
    await screen.findByRole('region', { name: "Today's stats" })
    const gameLoads = () => mockGet.mock.calls.filter(([url]) => url === '/games').length
    const loadsBefore = gameLoads()

    act(() => {
      window.dispatchEvent(new CustomEvent('favorite-changed', { detail: { gameId: 3, isFavorite: true, optimistic: true } }))
    })
    expect(gameLoads()).toBe(loadsBefore)

    act(() => {
      window.dispatchEvent(new CustomEvent('favorite-changed', { detail: { gameId: 3, isFavorite: true, confirmed: true } }))
    })
    await waitFor(() => expect(gameLoads()).toBe(loadsBefore + 1))
  })
})
