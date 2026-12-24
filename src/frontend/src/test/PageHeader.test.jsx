import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import PageHeader from '../components/ui/PageHeader'

describe('PageHeader', () => {
  it('names the browser tab after the page, and gives it back when leaving', () => {
    const { unmount } = render(<PageHeader title="Friends" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Friends' })).toBeInTheDocument()
    expect(document.title).toBe('Friends · Daily Challenges')

    unmount()

    expect(document.title).toBe('Daily Challenges')
  })

  it('uses the document title when the page title alone would not say enough', () => {
    render(<PageHeader title={<b>caaz</b>} documentTitle="caaz's submission" />)

    expect(document.title).toBe("caaz's submission · Daily Challenges")
  })
})
