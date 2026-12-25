import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

let mockAdapter = null
vi.mock('../hooks/useAdapter', () => ({
  default: () => mockAdapter,
  useHasAdapter: () => null,
}))

const mockToggle = vi.fn()
const mockUseFavorite = vi.fn()
vi.mock('../hooks/useFavorite', () => ({
  default: (...args) => mockUseFavorite(...args),
}))

import FavoriteButton from '../components/ui/FavoriteButton'

const inRouter = ui => render(<MemoryRouter>{ui}</MemoryRouter>)

const aGame = overrides => ({
  id: 3,
  name: 'Wordle',
  url: 'https://wordle.example/',
  imageUrl: null,
  isFavorite: false,
  hasSubmittedForLatest: false,
  ...overrides,
})

beforeEach(() => {
  mockAdapter = null
  mockToggle.mockReset()
  mockUseFavorite.mockReset()
  mockUseFavorite.mockImplementation((gameId, initial) => ({ isFavorite: Boolean(initial), toggle: mockToggle, loading: false }))
})

describe('FavoriteButton', () => {
  it('names the game in its label', () => {
    inRouter(<FavoriteButton game={aGame()} />)

    expect(screen.getByRole('button', { name: 'Add Wordle to favorites' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('falls back to a generic label without a game name', () => {
    inRouter(<FavoriteButton game={{ id: 1, isFavorite: true }} />)

    expect(screen.getByRole('button', { name: 'Remove from favorites' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('toggles the favourite when clicked', () => {
    inRouter(<FavoriteButton game={aGame()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Add Wordle to favorites' }))

    expect(mockToggle).toHaveBeenCalledTimes(1)
  })

  it('is disabled while saving', () => {
    mockUseFavorite.mockReturnValue({ isFavorite: false, toggle: mockToggle, loading: true })

    inRouter(<FavoriteButton game={aGame()} />)

    expect(screen.getByRole('button', { name: 'Add Wordle to favorites' })).toBeDisabled()
  })

  it('renders the same markup as before the refactor', () => {
    const { container } = inRouter(<FavoriteButton game={aGame()} sx={{ color: 'white' }} />)

    expect(container.innerHTML).toMatchSnapshot()
  })
})
