import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../hooks/useRequireAuth', () => ({
  default: () => ({ user: { id: 1, username: 'me' }, loading: false, fetchMe: vi.fn() }),
}))

const GAMES = [
  { id: 1, name: 'Game A', url: 'https://a.example/', isFavorite: true },
  { id: 2, name: 'Game B', url: 'https://b.example/', isFavorite: true },
]
vi.mock('../hooks/usePlayableFavorites', () => ({
  default: () => ({
    total: 2, submittedCount: 0, pendingGames: GAMES, playable: GAMES, playableCount: 2,
    loading: false, checkingPlayable: false, error: false, reload: () => {},
  }),
}))

// Stand-in for the extension capture hook: real React state, plus a handle
// so the test can simulate what a capture does.
const capture = { current: null }
const cancelCapture = vi.fn()
vi.mock('../hooks/useScoreCapture', async () => {
  const { useState } = await vi.importActual('react')
  return {
    useScoreCapture: () => {
      const [score, setScore] = useState('')
      const [capturedFile, setCapturedFile] = useState(null)
      const [showSubmission, setShowSubmission] = useState(false)
      const [capturing, setCapturing] = useState(false)
      const api = {
        score, setScore, capturedFile, setCapturedFile, showSubmission, setShowSubmission,
        submitScore: () => {}, canCapture: true, capturing, setCapturing, captureError: null,
        cancelCapture: () => { cancelCapture(); setCapturing(false) },
      }
      capture.current = api
      return api
    },
  }
})

vi.mock('../components/ui/GameIframePlayer', () => ({
  default: ({ title }) => <div data-testid="iframe">{title}</div>,
}))

vi.mock('../components/SubmissionForm/SubmissionForm', () => ({
  default: ({ gameId, initialScore, initialScreenshot, onSubmitted }) => (
    <div data-testid="form">
      <span data-testid="form-game">{String(gameId)}</span>
      <span data-testid="form-score">{initialScore}</span>
      <span data-testid="form-file">{initialScreenshot ? initialScreenshot.name : ''}</span>
      <button onClick={() => onSubmitted({ submission: {}, xpGain: 60 })}>Send score</button>
    </div>
  ),
}))

import DashboardPlay from '../pages/DashboardPlay'

function renderPage() {
  return render(<MemoryRouter><DashboardPlay /></MemoryRouter>)
}

function simulateSuccessfulCapture(score, fileName) {
  act(() => {
    capture.current.setScore(score)
    capture.current.setCapturedFile(new File(['x'], fileName, { type: 'image/webp' }))
    capture.current.setShowSubmission(true)
  })
}

describe('DashboardPlay', () => {
  beforeEach(() => {
    capture.current = null
    cancelCapture.mockClear()
  })

  it('shows Submit only when the extension can capture', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument()
  })

  it('pre-fills the submission form with a successful capture', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Game A' })).toBeInTheDocument()

    simulateSuccessfulCapture('12345', 'a.webp')

    expect(screen.getByTestId('form-score')).toHaveTextContent('12345')
    expect(screen.getByTestId('form-file')).toHaveTextContent('a.webp')
  })

  it('Skip after a capture shows the next game in the iframe and drops the captured data', () => {
    renderPage()
    simulateSuccessfulCapture('12345', 'a.webp')

    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))

    expect(screen.getByRole('heading', { name: 'Game B' })).toBeInTheDocument()
    expect(screen.getByTestId('iframe')).toHaveTextContent('Game B')
    expect(screen.queryByTestId('form')).not.toBeInTheDocument()
    expect(capture.current.score).toBe('')
    expect(capture.current.capturedFile).toBeNull()
  })

  it('opens an empty form for the next game when its capture finds nothing', () => {
    renderPage()
    simulateSuccessfulCapture('12345', 'a.webp')
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))

    act(() => { capture.current.setShowSubmission(true) })

    expect(screen.getByTestId('form-game')).toHaveTextContent('2')
    expect(screen.getByTestId('form-score')).toHaveTextContent('')
    expect(screen.getByTestId('form-file')).toHaveTextContent('')
  })

  it('disables Skip while a capture is running', () => {
    renderPage()
    act(() => { capture.current.setCapturing(true) })
    expect(screen.getByRole('button', { name: 'Skip' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Capturing…' })).toBeDisabled()

    act(() => { capture.current.setCapturing(false) })
    expect(screen.getByRole('button', { name: 'Skip' })).toBeEnabled()
  })

  it('Skip cancels any capture in flight before moving to the next game', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(cancelCapture).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('heading', { name: 'Game B' })).toBeInTheDocument()
  })

  it('marks the current, landed and skipped games on the flight path', () => {
    renderPage()
    const stops = () => within(screen.getByRole('list', { name: 'Flight path' })).getAllByRole('listitem')
    expect(stops()[0]).toHaveAttribute('aria-current', 'step')
    expect(stops()[1]).toHaveTextContent('Up next')

    simulateSuccessfulCapture('12345', 'a.webp')
    fireEvent.click(screen.getByRole('button', { name: 'Send score' }))

    expect(stops()[0]).toHaveTextContent('Landed')
    expect(stops()[1]).toHaveAttribute('aria-current', 'step')
  })

  it('sums the flight up after the last game', () => {
    renderPage()
    simulateSuccessfulCapture('12345', 'a.webp')
    fireEvent.click(screen.getByRole('button', { name: 'Send score' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))

    const debrief = screen.getByRole('region', { name: 'Debrief' })
    expect(within(debrief).getByText('1 of 2 landed')).toBeInTheDocument()
    expect(within(debrief).getByText('You earned +60 XP on this flight.')).toBeInTheDocument()
    expect(within(debrief).getAllByRole('listitem').map(row => row.textContent)).toEqual([expect.stringContaining('Game Alanded · +60 XP'), expect.stringContaining('Game Bskipped')])
    expect(within(debrief).getByRole('link', { name: 'Back to Mission Control' })).toHaveAttribute('href', '/')
  })

  it('says so when every game was skipped', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))

    expect(screen.getByText(/^Nothing landed this time/)).toBeInTheDocument()
  })
})
