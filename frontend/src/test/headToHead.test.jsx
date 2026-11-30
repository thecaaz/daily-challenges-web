import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

let mockUser = { id: 1, username: 'me' }
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser }),
}))

vi.mock('../contexts/SnackbarContext', () => ({
  useSnackbar: () => ({ showSnackbar: vi.fn() }),
}))

const mockGet = vi.fn()
vi.mock('../api', () => ({
  default: { get: (...args) => mockGet(...args) },
  getApiRoot: () => '',
}))

import UserProfile from '../pages/UserProfile'
import HeadToHeadSection from '../components/Profile/HeadToHeadSection'
import SeriesRecordBanner from '../components/Compare/SeriesRecordBanner'
import { describeRecord, describeRun, formatRecord, formatSeries } from '../utils/headToHeadText'

const inRouter = ui => render(<MemoryRouter>{ui}</MemoryRouter>)

const record = (wins, losses) => ({ wins, losses, meetings: wins + losses })

const headToHead = {
  userId: 1,
  username: 'me',
  opponentId: 7,
  opponentUsername: 'carol',
  record: record(5, 2),
  currentRun: { winnerUserId: 7, winnerUsername: 'carol', length: 4 },
  lastMeetingDay: '2026-06-14',
  games: [
    { gameId: 10, gameName: 'Wordle', rankingMode: 'lowest', record: record(4, 1), currentRun: { winnerUserId: 1, winnerUsername: 'me', length: 2 }, lastMeetingDay: '2026-06-14' },
    { gameId: 20, gameName: 'Tetris', rankingMode: 'highest', record: record(1, 1), currentRun: { winnerUserId: 7, winnerUsername: 'carol', length: 1 }, lastMeetingDay: '2026-06-10' },
  ],
}

const noMeetings = { ...headToHead, record: record(0, 0), currentRun: undefined, lastMeetingDay: undefined, games: [] }

function respondWith(data) {
  mockGet.mockResolvedValue({ data })
}

describe('HeadToHeadSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads the viewer\'s record against the profile user', async () => {
    respondWith(headToHead)

    inRouter(<HeadToHeadSection viewerId={1} opponentId={7} />)

    await screen.findByText('5–2')
    expect(mockGet).toHaveBeenCalledWith('/users/1/head-to-head/7')
  })

  it('shows the overall record against the opponent', async () => {
    respondWith(headToHead)

    inRouter(<HeadToHeadSection viewerId={1} opponentId={7} />)

    expect(await screen.findByLabelText('5 wins, 2 losses')).toHaveTextContent('5–2')
    expect(screen.getByText('W–L vs carol')).toBeInTheDocument()
  })

  it('shows who is on the overall current run', async () => {
    respondWith(headToHead)

    inRouter(<HeadToHeadSection viewerId={1} opponentId={7} />)

    expect(await screen.findByText('carol has won the last 4')).toBeInTheDocument()
  })

  it('shows the last meeting day', async () => {
    respondWith(headToHead)

    inRouter(<HeadToHeadSection viewerId={1} opponentId={7} />)

    expect(await screen.findByText('Last met on 2026-06-14')).toBeInTheDocument()
  })

  async function renderGameRows() {
    respondWith(headToHead)
    inRouter(<HeadToHeadSection viewerId={1} opponentId={7} />)
    const list = await screen.findByRole('list', { name: 'Head-to-head by game' })
    return within(list).getAllByRole('listitem')
  }

  it('links each game to its page', async () => {
    const [wordle] = await renderGameRows()

    expect(within(wordle).getByRole('link', { name: 'Wordle' })).toHaveAttribute('href', '/games/10')
  })

  it('shows each game\'s record', async () => {
    const [wordle, tetris] = await renderGameRows()

    expect(within(wordle).getByLabelText('4 wins, 1 loss')).toHaveTextContent('4–1')
    expect(within(tetris).getByLabelText('1 win, 1 loss')).toHaveTextContent('1–1')
  })

  it('shows each game\'s current run', async () => {
    const [wordle, tetris] = await renderGameRows()

    expect(within(wordle).getByText('You have won the last 2')).toBeInTheDocument()
    expect(within(tetris).getByText('carol won the last meeting')).toBeInTheDocument()
  })

  it('marks only lowest-score games', async () => {
    const [wordle, tetris] = await renderGameRows()

    expect(within(wordle).getByText('lowest score wins')).toBeInTheDocument()
    expect(within(tetris).queryByText('lowest score wins')).toBeNull()
  })

  it('shows a quiet empty state when the users have never met', async () => {
    respondWith(noMeetings)

    inRouter(<HeadToHeadSection viewerId={1} opponentId={7} />)

    expect(await screen.findByText(/No meetings with carol yet/)).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('renders nothing when the record cannot be loaded', async () => {
    mockGet.mockRejectedValue(new Error('boom'))

    const { container } = inRouter(<HeadToHeadSection viewerId={1} opponentId={7} />)

    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })

  it('does not ask for a record against yourself', () => {
    const { container } = inRouter(<HeadToHeadSection viewerId={1} opponentId={1} />)

    expect(container).toBeEmptyDOMElement()
    expect(mockGet).not.toHaveBeenCalled()
  })
})

describe('SeriesRecordBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUser = { id: 99, username: 'bystander' }
  })

  const submission = (userId, gameId = 10) => ({ id: userId * 100, userId, gameId })

  async function renderBanner() {
    respondWith(headToHead)
    inRouter(<SeriesRecordBanner first={submission(1)} second={submission(7)} />)
    return screen.findByRole('region', { name: 'Series record' })
  }

  it('loads the first submitter\'s record against the second', async () => {
    await renderBanner()

    expect(mockGet).toHaveBeenCalledWith('/users/1/head-to-head/7')
  })

  it('shows the series in the compared game', async () => {
    const banner = await renderBanner()

    expect(within(banner).getByText('Series in Wordle')).toBeInTheDocument()
    expect(within(banner).getByText('me 4–1 carol')).toBeInTheDocument()
  })

  it('shows the current run in the compared game', async () => {
    const banner = await renderBanner()

    expect(within(banner).getByText('me has won the last 2')).toBeInTheDocument()
  })

  it('shows the overall series', async () => {
    const banner = await renderBanner()

    expect(within(banner).getByText('Overall: me 5–2 carol')).toBeInTheDocument()
  })

  it('shows only the overall series when they never met in this game', async () => {
    respondWith(headToHead)

    inRouter(<SeriesRecordBanner first={submission(1, 30)} second={submission(7, 30)} />)

    const banner = await screen.findByRole('region', { name: 'Series record' })
    expect(within(banner).queryByText(/Series in/)).toBeNull()
    expect(within(banner).getByText('Overall: me 5–2 carol')).toBeInTheDocument()
  })

  it('renders nothing for two submissions of the same user', () => {
    const { container } = inRouter(<SeriesRecordBanner first={submission(1)} second={submission(1)} />)

    expect(container).toBeEmptyDOMElement()
    expect(mockGet).not.toHaveBeenCalled()
  })

  it('renders nothing when one submission is anonymous', () => {
    const { container } = inRouter(<SeriesRecordBanner first={submission(1)} second={{ id: 5, userId: null, gameId: 10 }} />)

    expect(container).toBeEmptyDOMElement()
    expect(mockGet).not.toHaveBeenCalled()
  })

  it('renders nothing when the two users have never met', async () => {
    respondWith(noMeetings)

    const { container } = inRouter(<SeriesRecordBanner first={submission(1)} second={submission(7)} />)

    await waitFor(() => expect(mockGet).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})

describe('UserProfile head-to-head', () => {
  const profile = { userId: 7, username: 'carol', topGames: [] }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGet.mockImplementation(url => {
      if (url === '/users/7/profile') return Promise.resolve({ data: profile })
      if (url === '/users/1/head-to-head/7') return Promise.resolve({ data: headToHead })
      if (url === '/friends/status/7') return Promise.resolve({ data: { status: 'none' } })
      return Promise.resolve({ data: [] })
    })
  })

  const renderProfile = () => render(
    <MemoryRouter initialEntries={['/users/7']}>
      <Routes><Route path="/users/:id" element={<UserProfile />} /></Routes>
    </MemoryRouter>,
  )

  it('shows the viewer\'s head-to-head on someone else\'s profile', async () => {
    mockUser = { id: 1, username: 'me' }

    renderProfile()

    expect(await screen.findByRole('region', { name: 'Head-to-head' })).toBeInTheDocument()
    expect(await screen.findByText('carol has won the last 4')).toBeInTheDocument()
  })

  it('has no head-to-head on your own profile', async () => {
    mockUser = { id: 7, username: 'carol' }

    renderProfile()

    expect(await screen.findByText('Top games')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Head-to-head' })).toBeNull()
    expect(mockGet).not.toHaveBeenCalledWith(expect.stringContaining('head-to-head'))
  })
})

describe('head-to-head wording', () => {
  const carolsRun = length => ({ winnerUserId: 7, winnerUsername: 'carol', length })
  const viewersRun = length => ({ winnerUserId: 1, winnerUsername: 'me', length })

  it('formats a record as wins–losses', () => {
    expect(formatRecord(record(24, 23))).toBe('24–23')
  })

  it('spells a record out with singular and plural counts', () => {
    expect(describeRecord(record(1, 2))).toBe('1 win, 2 losses')
  })

  it('formats a series between both names', () => {
    expect(formatSeries(record(3, 2), 'alice', 'bob')).toBe('alice 3–2 bob')
  })

  it('names the other user on a single-meeting run', () => {
    expect(describeRun(carolsRun(1), 1)).toBe('carol won the last meeting')
  })

  it('counts the meetings of a longer run', () => {
    expect(describeRun(carolsRun(4), 1)).toBe('carol has won the last 4')
  })

  it('addresses the viewer on their own run', () => {
    expect(describeRun(viewersRun(1), 1)).toBe('You won the last meeting')
    expect(describeRun(viewersRun(2), 1)).toBe('You have won the last 2')
  })

  it('says nothing without a run', () => {
    expect(describeRun(undefined, 1)).toBe('')
  })
})
