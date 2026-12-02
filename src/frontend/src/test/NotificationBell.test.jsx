import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const me = { id: 5, username: 'me' }
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: me, loading: false }),
}))

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mockNavigate,
}))

const mockGet = vi.fn()
const mockPost = vi.fn()
const mockDelete = vi.fn()
vi.mock('../api', () => ({
  default: {
    get: (...a) => mockGet(...a),
    post: (...a) => mockPost(...a),
    delete: (...a) => mockDelete(...a),
  },
  getApiRoot: () => '',
}))

import NotificationBell, { notificationRoute } from '../components/NotificationBell'

describe('notificationRoute', () => {
  it.each([
    [{ type: 'friend_request', actorUserId: 9 }, '/friends'],
    [{ type: 'friend_request_accepted', actorUserId: 9 }, '/friends'],
    [{ type: 'league_invite' }, '/leagues'],
    [{ type: 'league_joined' }, '/leagues'],
    [{ type: 'achievement' }, '/users/5'],
    [{ type: 'day_win', gameId: 3, scoringDay: '2026-11-03', rank: 1 }, '/games/3?scoringDay=2026-11-03'],
    [{ type: 'day_placement', gameId: 3, scoringDay: '2026-11-03', rank: 2 }, '/games/3?scoringDay=2026-11-03'],
    [{ type: 'day_placement', gameId: 3 }, '/games/3'],
    [{ type: 'day_win' }, null],
    [{ type: 'something_new' }, null],
  ])('%j -> %s', (n, expected) => {
    expect(notificationRoute(n, me)).toBe(expected)
  })

  it('never adds a ?tab query to /friends', () => {
    expect(notificationRoute({ type: 'friend_request' }, me)).not.toContain('?')
  })
})

const notifications = [
  { id: 1, type: 'day_placement', gameId: 3, scoringDay: '2026-11-03', rank: 2, message: 'You placed 2nd', isRead: true, createdAt: '2026-11-04T08:00:00Z' },
  { id: 2, type: 'league_invite', message: 'Invited to a league', isRead: true, createdAt: '2026-11-04T08:00:00Z' },
  { id: 3, type: 'achievement', message: 'Achievement unlocked', isRead: false, createdAt: '2026-11-04T08:00:00Z' },
]

function renderBell() {
  mockGet.mockImplementation((url) => {
    if (url === '/notifications/unread-count') return Promise.resolve({ data: { unreadCount: 1 } })
    return Promise.resolve({ data: { items: notifications, unreadCount: 1 } })
  })
  mockPost.mockResolvedValue({})
  render(<MemoryRouter><NotificationBell /></MemoryRouter>)
}

async function openBell() {
  fireEvent.click(screen.getByRole('button'))
  await waitFor(() => expect(screen.getByText('Invited to a league')).toBeInTheDocument())
}

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('routes a league notification to /leagues', async () => {
    renderBell()
    await openBell()
    fireEvent.click(screen.getByText('Invited to a league'))
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/leagues'))
  })

  it('routes an achievement to the own profile and marks it read', async () => {
    renderBell()
    await openBell()
    fireEvent.click(screen.getByText('Achievement unlocked'))
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/users/5'))
    expect(mockPost).toHaveBeenCalledWith('/notifications/3/read')
  })

  it('shows unread notifications in bold', async () => {
    renderBell()
    await openBell()
    expect(screen.getByText('Achievement unlocked')).toHaveStyle({ fontWeight: '600' })
    expect(screen.getByText('Invited to a league')).toHaveStyle({ fontWeight: '400' })
  })

  it('shows a rank chip only when the notification has a rank', async () => {
    renderBell()
    await openBell()
    expect(screen.getByText('#2')).toBeInTheDocument()
    expect(screen.queryByText('#—')).not.toBeInTheDocument()
  })

  it('puts a notification back when deleting it fails', async () => {
    let fail
    mockDelete.mockReturnValue(new Promise((_, reject) => { fail = reject }))
    renderBell()
    await openBell()
    const removeButtons = screen.getAllByLabelText('Remove notification')
    fireEvent.click(removeButtons[1])
    expect(mockDelete).toHaveBeenCalledWith('/notifications/2')
    await waitFor(() => expect(screen.queryByText('Invited to a league')).not.toBeInTheDocument())
    fail(new Error('boom'))
    await waitFor(() => expect(screen.getByText('Invited to a league')).toBeInTheDocument())
  })

  it('shows the unread count from the server on the badge', async () => {
    renderBell()

    await waitFor(() => expect(screen.getByText('1')).toBeInTheDocument())
    expect(mockGet).toHaveBeenCalledWith('/notifications/unread-count')
  })

  it('names the bell with the unread count', async () => {
    renderBell()

    expect(await screen.findByRole('button', { name: 'Notifications, 1 unread' })).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('marks unread notifications in their time line', async () => {
    renderBell()
    await openBell()

    expect(screen.getAllByText(/· unread$/)).toHaveLength(1)
  })

  it('polls the unread count every 30 seconds', async () => {
    vi.useFakeTimers()
    try {
      renderBell()
      await act(() => vi.advanceTimersByTimeAsync(0))
      const callsAfterMount = mockGet.mock.calls.length

      await act(() => vi.advanceTimersByTimeAsync(30000))

      expect(mockGet.mock.calls.length).toBe(callsAfterMount + 1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('stops polling while the tab is hidden and refreshes as soon as it is shown again', async () => {
    vi.useFakeTimers()
    let visibilityState = 'visible'
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibilityState })
    const showTab = async state => {
      visibilityState = state
      await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    }
    try {
      renderBell()
      await act(() => vi.advanceTimersByTimeAsync(0))
      const unreadCountCalls = () => mockGet.mock.calls.filter(([url]) => url === '/notifications/unread-count').length
      const afterMount = unreadCountCalls()

      await showTab('hidden')
      await act(() => vi.advanceTimersByTimeAsync(90_000))
      expect(unreadCountCalls()).toBe(afterMount)

      await showTab('visible')
      await act(() => vi.advanceTimersByTimeAsync(0))
      expect(unreadCountCalls()).toBe(afterMount + 1)

      await act(() => vi.advanceTimersByTimeAsync(30_000))
      expect(unreadCountCalls()).toBe(afterMount + 2)
    } finally {
      delete document.visibilityState
      vi.useRealTimers()
    }
  })

  it('marks all notifications read', async () => {
    renderBell()
    await openBell()

    fireEvent.click(screen.getByText('Mark all read'))

    await waitFor(() => expect(screen.queryByText('Mark all read')).not.toBeInTheDocument())
    expect(mockPost).toHaveBeenCalledWith('/notifications/read-all')
  })

  it('keeps the notifications when marking all read fails', async () => {
    renderBell()
    await openBell()
    mockPost.mockRejectedValue(new Error('offline'))

    fireEvent.click(screen.getByText('Mark all read'))

    await waitFor(() => expect(mockPost).toHaveBeenCalledWith('/notifications/read-all'))
    expect(screen.getByText('Mark all read')).toBeInTheDocument()
  })

  it('still navigates when marking a notification read fails', async () => {
    renderBell()
    await openBell()
    mockPost.mockRejectedValue(new Error('offline'))

    fireEvent.click(screen.getByText('Achievement unlocked'))

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/users/5'))
  })

  it('does not mark an already read notification again', async () => {
    renderBell()
    await openBell()

    fireEvent.click(screen.getByText('Invited to a league'))

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/leagues'))
    expect(mockPost).not.toHaveBeenCalled()
  })

  it('shows an empty state without notifications', async () => {
    mockGet.mockResolvedValue({ data: { items: [], unreadCount: 0 } })
    render(<MemoryRouter><NotificationBell /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button'))

    expect(await screen.findByText('No notifications yet')).toBeInTheDocument()
  })
})
