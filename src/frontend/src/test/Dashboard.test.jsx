import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent, act, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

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

vi.mock('../components/dashboard/GameRow', () => ({
  default: ({ game, caption }) => (
    <li data-testid="game-row">{game.name}|fav:{String(!!game.isFavorite)}|{caption ?? ''}</li>
  ),
}))
vi.mock('../components/dashboard/FriendActivityRow', () => ({
  default: ({ activity }) => <li data-testid="activity-row">{activity.gameName}|fav:{String(!!activity.isFavorite)}</li>,
}))
vi.mock('../components/dashboard/RankRow', () => ({
  default: ({ rank, game }) => <li data-testid="rank-row">{rank.gameName}#{rank.rank}|{game?.url ?? 'no game'}</li>,
}))
vi.mock('../components/dashboard/socialDial/SocialDialCard', () => ({
  default: ({ games, friends }) => <div data-testid="dial">{games.map(game => game.name).join(',')}|{friends.length} friends</div>,
}))

import Dashboard from '../pages/Dashboard'

const HOUR_MS = 60 * 60 * 1000

const NO_FAVORITES = {
  total: 0, submittedCount: 0, pendingGames: [], playable: [], playableCount: 0,
  loading: false, checkingPlayable: false, error: false, reload: () => {},
}

const dashboard = {
  recentGames: [
    { game: { id: 3, name: 'Wordle', isFavorite: false }, todayCount: 2 },
    { game: { id: 4, name: 'Cutle', isFavorite: true }, todayCount: 1 },
  ],
  friendActivity: [{ gameId: 3, gameName: 'Wordle', isFavorite: false }],
  friends: [{ userId: 9, username: 'pal', level: 4, streak: 2, lastSubmissionAt: null }],
  xpEarnedToday: 25,
  userTodayRanks: [{ gameId: 4, gameName: 'Cutle', rank: 1 }],
  activeGameCount: 12,
  submissionCountToday: 40,
}

function aGame(id, name, { resetsInHours = 5, ...flags } = {}) {
  const end = new Date(Date.now() + resetsInHours * HOUR_MS)
  const start = new Date(end.getTime() - 24 * HOUR_MS)
  return {
    id, name, url: `https://${name.toLowerCase()}.example/`, isFavorite: false, hasSubmittedForLatest: false,
    currentScoringDay: '2026-12-02', currentScoringDayUtcStart: start.toISOString(), currentScoringDayUtcEnd: end.toISOString(),
    ...flags,
  }
}

function serve({ dashboardData = dashboard, games = [] } = {}) {
  mockGet.mockImplementation(async url => ({ data: url === '/games' ? games : dashboardData }))
}

function renderPage() {
  return render(<MemoryRouter><Dashboard /></MemoryRouter>)
}

function statValue(label) {
  const stats = screen.getByRole('region', { name: "Today's stats" })
  return within(stats).getByText(label).previousSibling.textContent
}

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFavorites = NO_FAVORITES
  })

  it('shows the server totals, friend count, activity and XP stat cards', async () => {
    serve()
    renderPage()

    await screen.findByRole('region', { name: "Today's stats" })
    expect(statValue('Active today')).toBe('12')
    expect(statValue('Submissions today')).toBe('40')
    expect(statValue('Friends')).toBe('1')
    expect(statValue('Friend activity')).toBe('1 game')
    expect(statValue('XP earned today')).toBe('+25')
    expect(mockGet).toHaveBeenCalledWith('/dashboard')
  })

  it('falls back to counting the lists when the server sends no totals', async () => {
    serve({ dashboardData: { ...dashboard, activeGameCount: undefined, submissionCountToday: undefined } })
    renderPage()

    await screen.findByRole('region', { name: "Today's stats" })
    expect(statValue('Active today')).toBe('2')
    expect(statValue('Submissions today')).toBe('3')
  })

  it('hides friend activity and XP cards when there are none', async () => {
    serve({ dashboardData: { ...dashboard, friendActivity: [], xpEarnedToday: 0 } })
    renderPage()

    const stats = await screen.findByRole('region', { name: "Today's stats" })
    expect(within(stats).queryByText('Friend activity')).not.toBeInTheDocument()
    expect(within(stats).queryByText('XP earned today')).not.toBeInTheDocument()
  })

  it('lists active games with their player count, friend activity, ranks and friends', async () => {
    serve({ games: [aGame(4, 'Cutle', { isFavorite: true, hasSubmittedForLatest: true })] })
    renderPage()

    await screen.findByText('Active Today')
    const games = screen.getAllByTestId('game-row').map(r => r.textContent)
    expect(games).toEqual(['Wordle|fav:false|2 players today', 'Cutle|fav:true|1 player today'])
    expect(screen.getByTestId('activity-row')).toHaveTextContent('Wordle|fav:false')
    expect(await screen.findByTestId('rank-row')).toHaveTextContent('Cutle#1|https://cutle.example/')
    expect(screen.getByRole('link', { name: 'pal' })).toHaveAttribute('href', '/users/9')
    expect(screen.getByRole('link', { name: 'Add friends' })).toHaveAttribute('href', '/friends')
  })

  it('shows the empty texts when there is no activity', async () => {
    serve({ dashboardData: {} })
    renderPage()

    expect(await screen.findByText('No games have submissions today yet.')).toBeInTheDocument()
    expect(screen.getByText("Add friends to see what they're playing.")).toBeInTheDocument()
    expect(screen.getByText('Play a game to see your ranks.')).toBeInTheDocument()
    expect(screen.getByText('No friends yet. Add some!')).toBeInTheDocument()
    expect(await screen.findByText('Star games to track them here.')).toBeInTheDocument()
  })

  it('tells a user with friends that nobody played recently', async () => {
    serve({ dashboardData: { friends: [{ userId: 9, username: 'pal' }] } })
    renderPage()

    expect(await screen.findByText('No friend activity in the last 7 days.')).toBeInTheDocument()
  })

  it('shows favourites progress and the favourites still to play with their time left', async () => {
    serve({
      dashboardData: { recentGames: [{ game: { id: 5, name: 'MapTap' }, todayCount: 4 }] },
      games: [
        aGame(4, 'Cutle', { isFavorite: true, hasSubmittedForLatest: true }),
        aGame(5, 'MapTap', { isFavorite: true, resetsInHours: 2.5 }),
        aGame(6, 'BlindCut', { isFavorite: true, resetsInHours: 9 }),
        aGame(7, 'Other'),
      ],
    })
    renderPage()

    expect(await screen.findByText('1 / 3')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: '1 of 3 favourites submitted' })).toHaveAttribute('aria-valuenow', '33')
    const pending = screen.getAllByTestId('game-row').map(row => row.textContent).filter(text => /left/.test(text))
    expect(pending).toEqual([
      expect.stringMatching(/^MapTap\|fav:true\|2h (29|30)m left · 4 played$/),
      expect.stringMatching(/^BlindCut\|fav:true\|(8h 59m|9h 00m) left · 0 played$/),
    ])
  })

  it('shows the play queue size and links to the favourites player', async () => {
    mockFavorites = { ...NO_FAVORITES, playableCount: 2, playable: [aGame(5, 'MapTap'), aGame(6, 'BlindCut')] }
    serve()
    renderPage()

    const play = await screen.findByRole('link', { name: 'Play (2)' })
    expect(play).toHaveAttribute('href', '/dashboard/play')
    expect(screen.getByText('Queue')).toBeInTheDocument()
  })

  it('shows an ellipsis while checking playable games and disables Play when none', async () => {
    mockFavorites = { ...NO_FAVORITES, checkingPlayable: true }
    serve({ dashboardData: {} })
    renderPage()

    const play = await screen.findByText('Play (…)')
    expect(play.closest('a')).toHaveAttribute('aria-disabled', 'true')
  })

  it('puts favourites, played and active games on the dial, soonest reset first', async () => {
    serve({
      games: [
        aGame(1, 'Late', { isFavorite: true, resetsInHours: 20 }),
        aGame(2, 'Unrelated', { resetsInHours: 1 }),
        aGame(3, 'Wordle', { resetsInHours: 10 }),
        aGame(8, 'Played', { hasSubmittedForLatest: true, resetsInHours: 3 }),
      ],
    })
    renderPage()

    expect(await screen.findByTestId('dial')).toHaveTextContent('Played,Wordle,Late|1 friends')
  })

  it('shows an error with Retry when the dashboard fails to load', async () => {
    serve()
    mockGet.mockImplementationOnce(async () => { throw new Error('boom') })
    renderPage()

    expect(await screen.findByText('Could not load the dashboard.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('region', { name: "Today's stats" })).toBeInTheDocument()
    expect(mockGet.mock.calls.filter(([url]) => url === '/dashboard')).toHaveLength(2)
  })

  it('updates favorite flags when a favorite-changed event fires', async () => {
    serve()
    renderPage()
    await screen.findByText('Active Today')

    act(() => {
      window.dispatchEvent(new CustomEvent('favorite-changed', { detail: { gameId: '3', isFavorite: true, optimistic: true } }))
    })

    await waitFor(() => expect(screen.getAllByTestId('game-row')[0]).toHaveTextContent('Wordle|fav:true'))
    expect(screen.getByTestId('activity-row')).toHaveTextContent('Wordle|fav:true')
    expect(screen.getAllByTestId('game-row')[1]).toHaveTextContent('Cutle|fav:true')
  })

  it('ignores favorite-changed events without a game id', async () => {
    serve()
    renderPage()
    await screen.findByText('Active Today')

    act(() => {
      window.dispatchEvent(new CustomEvent('favorite-changed', { detail: { isFavorite: true } }))
    })

    expect(screen.getAllByTestId('game-row')[0]).toHaveTextContent('Wordle|fav:false')
  })

  it('reloads the games once a favourite change is confirmed', async () => {
    serve()
    renderPage()
    await screen.findByText('Active Today')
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
