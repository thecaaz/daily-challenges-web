import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import createAppTheme from '../theme'
import getTokens from '../styles/tokens'

const mockGet = vi.fn()
vi.mock('../api', () => ({
  default: { get: (...args) => mockGet(...args) },
  getApiRoot: () => '',
}))

vi.mock('../hooks/useFavorite', () => ({
  default: (gameId, initial) => ({ isFavorite: Boolean(initial), toggle: vi.fn(), loading: false }),
}))
vi.mock('../hooks/useAdapter', () => ({
  default: () => null,
  useHasAdapter: () => null,
}))

import VersionBadge from '../components/VersionBadge'
import HiddenScoresCard from '../components/ui/HiddenScoresCard'
import RankRow from '../components/dashboard/RankRow'
import AuthForm from '../components/ui/AuthForm'
import { LOGIN_CREDENTIALS } from '../utils/credentialRules'

const inRouter = ui => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('VersionBadge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the release version and opens its changelog', async () => {
    mockGet.mockImplementation(async url => ({
      data: url.includes('changelog') ? { changelog: '## Notes' } : { version: '1.30.0', rawVersion: '1.30.0+abc' },
    }))

    render(<VersionBadge />)
    fireEvent.click(await screen.findByRole('button', { name: '1.30.0+abc' }))
    expect(screen.getByText('v1.30.0')).toBeInTheDocument()

    expect(mockGet).toHaveBeenCalledWith('/info?include=release')
    expect(await screen.findByText('Changelog — 1.30.0')).toBeInTheDocument()
    expect(screen.getByText('Full: 1.30.0+abc')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Notes' })).toBeInTheDocument()
    expect(mockGet).toHaveBeenCalledWith('/info?include=changelog')
  })

  it('loads the changelog only when it is opened', async () => {
    mockGet.mockResolvedValue({ data: { version: '1.30.0' } })

    render(<VersionBadge />)
    await screen.findByRole('button', { name: '1.30.0' })

    expect(mockGet.mock.calls).toEqual([['/info?include=release']])
  })

  it('says so when the opened changelog cannot be loaded', async () => {
    mockGet.mockImplementation(async url => {
      if (url.includes('changelog')) throw new Error('down')
      return { data: { version: '1.30.0' } }
    })

    render(<VersionBadge />)
    fireEvent.click(await screen.findByRole('button', { name: '1.30.0' }))

    expect(await screen.findByText('No changelog available.')).toBeInTheDocument()
  })

  it('keeps a version that already starts with v', async () => {
    mockGet.mockResolvedValue({ data: { version: 'v2.0.0' } })

    render(<VersionBadge />)

    expect(await screen.findByRole('button', { name: 'v2.0.0' })).toBeInTheDocument()
  })

  it('renders nothing when the release info cannot be loaded', async () => {
    mockGet.mockRejectedValue(new Error('down'))

    const { container } = render(<VersionBadge />)

    await waitFor(() => expect(mockGet).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing without a version', async () => {
    mockGet.mockResolvedValue({ data: {} })

    const { container } = render(<VersionBadge />)

    await waitFor(() => expect(mockGet).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})

describe('HiddenScoresCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const submitters = (count, usernames) => mockGet.mockResolvedValue({ data: { count, usernames } })

  it('loads today\'s submitters of the game and links to the submit page', async () => {
    submitters(1, ['alice'])

    inRouter(<HiddenScoresCard gameId={4} search="?x=1" />)

    expect(await screen.findByText('alice has already submitted')).toBeInTheDocument()
    expect(mockGet).toHaveBeenCalledWith('/submissions/game/4/today-submitters')
    expect(screen.getByRole('link', { name: 'Submit score' })).toHaveAttribute('href', '/submit/4?x=1')
  })

  it('shows a spinner while loading', () => {
    mockGet.mockReturnValue(new Promise(() => {}))

    inRouter(<HiddenScoresCard gameId={4} />)

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('names up to three submitters', async () => {
    submitters(3, ['a', 'b', 'c'])

    inRouter(<HiddenScoresCard gameId={4} />)

    expect(await screen.findByText('a, b and c have already submitted')).toBeInTheDocument()
  })

  it('counts more than three submitters', async () => {
    submitters(4, ['a', 'b', 'c', 'd'])

    inRouter(<HiddenScoresCard gameId={4} />)

    expect(await screen.findByText('4 players have already submitted')).toBeInTheDocument()
  })

  it('invites to be first when nobody submitted or the lookup fails', async () => {
    mockGet.mockRejectedValue(new Error('down'))

    inRouter(<HiddenScoresCard gameId={4} />)

    expect(await screen.findByText('🎯 Be the first to submit your score!')).toBeInTheDocument()
  })
})

describe('RankRow', () => {
  const rank = { gameId: 2, gameName: 'Wordle', score: 4120, totalSubmissions: 9 }
  const renderRow = (position, game) => inRouter(<RankRow rank={{ ...rank, rank: position }} game={game} />)

  it.each([1, 2, 3])('puts a medal on the game image for rank %i', position => {
    renderRow(position)

    expect(screen.getByRole('img', { name: `Rank ${position}` })).toHaveTextContent(String(position))
  })

  it('shows no medal below the podium', () => {
    renderRow(4)

    expect(screen.queryByRole('img', { name: /^Rank / })).not.toBeInTheDocument()
  })

  it('links to the game and shows the rank and score', () => {
    renderRow(2)

    expect(screen.getByRole('link', { name: 'Wordle' })).toHaveAttribute('href', '/games/2')
    expect(screen.getByText('#2 / 9')).toBeInTheDocument()
    expect(screen.getByText(/4,120/)).toBeInTheDocument()
  })

  it('uses the full game for the favourite and play buttons when given', () => {
    renderRow(1, { id: 2, name: 'Wordle', url: 'https://wordle.example/', isFavorite: true, hasSubmittedForLatest: true })

    expect(screen.getByRole('button', { name: 'Remove Wordle from favorites' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open Wordle in a new tab' })).toHaveAttribute('href', 'https://wordle.example/')
  })
})

describe('AuthForm', () => {
  it.each(['light', 'dark'])('colours the alternative link with the accent in %s mode', mode => {
    render(
      <ThemeProvider theme={createAppTheme(mode)}>
        <MemoryRouter>
          <AuthForm
            heading={{ title: 'Sign in' }}
            alternative={{ prefix: 'New here?', text: 'Register', to: '/register' }}
            credentials={LOGIN_CREDENTIALS}
          />
        </MemoryRouter>
      </ThemeProvider>
    )

    const link = screen.getByRole('link', { name: 'Register' })
    expect(link).toHaveAttribute('href', '/register')
    expect(link).toHaveStyle({ color: getTokens(mode).accent, fontWeight: 600 })
  })
})
