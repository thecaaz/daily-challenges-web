import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'

const mockShowSnackbar = vi.fn()
vi.mock('../contexts/SnackbarContext', () => ({ useSnackbar: () => ({ showSnackbar: mockShowSnackbar }) }))

import DialogLoadFailed from '../components/AppHeader/DialogLoadFailed'

describe('DialogLoadFailed', () => {
  it('tells the user the dialog could not be opened and closes again', () => {
    const onClose = vi.fn()

    render(<DialogLoadFailed onClose={onClose} />)

    expect(mockShowSnackbar).toHaveBeenCalledWith(expect.stringContaining("Couldn't open this"), 'error')
    expect(onClose).toHaveBeenCalled()
  })
})
