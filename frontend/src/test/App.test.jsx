import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}))
vi.mock('../components/GameBar', () => ({ default: () => null }))

import App from '../App'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  )
}

describe('App routes', () => {
  it('shows "Page not found" for an unknown path', () => {
    renderAt('/does-not-exist')

    expect(screen.getByRole('alert')).toHaveTextContent('Page not found.')
  })

  it('shows "Page not found" for an unknown nested path', () => {
    renderAt('/games/1/unknown')

    expect(screen.getByRole('alert')).toHaveTextContent('Page not found.')
  })
})
