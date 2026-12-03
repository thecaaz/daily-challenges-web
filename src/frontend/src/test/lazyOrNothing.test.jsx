import React, { Suspense } from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import lazyOrNothing from '../utils/lazyOrNothing'

describe('lazyOrNothing', () => {
  it('renders the loaded component', async () => {
    const Part = lazyOrNothing(() => Promise.resolve({ default: () => <span>loaded part</span> }))

    render(<Suspense fallback={null}><Part /></Suspense>)

    expect(await screen.findByText('loaded part')).toBeInTheDocument()
  })

  it('renders nothing instead of throwing when the chunk fails to load', async () => {
    const Part = lazyOrNothing(() => Promise.reject(new Error('Failed to fetch dynamically imported module')))

    const { container } = render(<div><span>still here</span><Suspense fallback={null}><Part /></Suspense></div>)

    expect(await screen.findByText('still here')).toBeInTheDocument()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(container.textContent).toBe('still here')
  })
})
