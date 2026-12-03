import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act, waitFor } from '@testing-library/react'

const mockRefresh = vi.fn()
const mockGet = vi.fn()
const mockPost = vi.fn()
const mockSetAccessToken = vi.fn()

vi.mock('../api', () => ({
  default: { get: (...a) => mockGet(...a), post: (...a) => mockPost(...a) },
  refreshSessionWithUser: (...a) => mockRefresh(...a),
  setAccessToken: (...a) => mockSetAccessToken(...a),
  AUTH_EXPIRED_EVENT: 'auth:expired',
}))

import { AuthProvider, useAuth, RESTORE_RETRY_DELAYS_MS, BACKGROUND_RESTORE_DELAYS_MS } from '../contexts/AuthContext'

const firstRenderUsers = []
function httpError(status) {
  return Object.assign(new Error(String(status)), { response: { status } })
}

function Child() {
  const { user, loading } = useAuth()
  const seen = React.useRef(false)
  if (!seen.current) { seen.current = true; firstRenderUsers.push({ user, loading }) }
  return <div data-testid="child">{user ? `hello ${user.username}` : 'anonymous'}</div>
}

function LogoutButton() {
  const { logout } = useAuth()
  return <button onClick={() => logout().catch(() => {})}>logout</button>
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    firstRenderUsers.length = 0
  })

  it('shows a loading screen instead of children while the session is being restored', () => {
    mockRefresh.mockImplementation(() => new Promise(() => {}))

    render(<AuthProvider><Child /></AuthProvider>)

    expect(screen.queryByTestId('child')).toBeNull()
    expect(screen.getByText('Loading…')).toBeInTheDocument()
  })

  it('retries a restore that failed only for now instead of showing a signed-in user as logged out', async () => {
    vi.useFakeTimers()
    mockRefresh
      .mockRejectedValueOnce(httpError(429))
      .mockRejectedValueOnce(httpError(503))
      .mockResolvedValueOnce({ accessToken: 't', user: { id: 2, username: 'bea' } })

    render(<AuthProvider><Child /></AuthProvider>)
    await act(async () => { await vi.advanceTimersByTimeAsync(RESTORE_RETRY_DELAYS_MS[0] + RESTORE_RETRY_DELAYS_MS[1]) })
    vi.useRealTimers()

    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello bea'))
    expect(mockRefresh).toHaveBeenCalledTimes(3)
  })

  it('shows a guest after the quick retries and signs the user in once a background retry succeeds', async () => {
    vi.useFakeTimers()
    const busy = RESTORE_RETRY_DELAYS_MS.length + 1
    for (let i = 0; i < busy; i++) mockRefresh.mockRejectedValueOnce(httpError(429))
    mockRefresh.mockResolvedValueOnce({ accessToken: 't', user: { id: 3, username: 'cy' } })

    render(<AuthProvider><Child /></AuthProvider>)
    await act(async () => { await vi.advanceTimersByTimeAsync(RESTORE_RETRY_DELAYS_MS.reduce((a, b) => a + b, 0)) })
    expect(screen.getByTestId('child')).toHaveTextContent('anonymous')

    await act(async () => { await vi.advanceTimersByTimeAsync(BACKGROUND_RESTORE_DELAYS_MS[0]) })
    vi.useRealTimers()

    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello cy'))
    expect(mockRefresh).toHaveBeenCalledTimes(busy + 1)
  })

  it('does not retry a restore the server refused', async () => {
    mockRefresh.mockRejectedValue(httpError(401))

    render(<AuthProvider><Child /></AuthProvider>)

    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('anonymous'))
    expect(mockRefresh).toHaveBeenCalledTimes(1)
  })

  it('gives children the restored user from their very first render', async () => {
    let finishRefresh
    mockRefresh.mockImplementation(() => new Promise(r => { finishRefresh = r }))
    mockGet.mockResolvedValue({ data: { id: 1, username: 'alice' } })
    render(<AuthProvider><Child /></AuthProvider>)

    await act(async () => { finishRefresh('token') })

    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello alice'))
    expect(firstRenderUsers).toEqual([{ user: { id: 1, username: 'alice' }, loading: false }])
    expect(mockGet).toHaveBeenCalledWith('/auth/me')
  })

  it('takes the user from the refresh response without asking /auth/me', async () => {
    mockRefresh.mockResolvedValue({ accessToken: 'token', user: { id: 1, username: 'alice' } })

    render(<AuthProvider><Child /></AuthProvider>)

    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello alice'))
    expect(firstRenderUsers).toEqual([{ user: { id: 1, username: 'alice' }, loading: false }])
    expect(mockGet).not.toHaveBeenCalled()
  })

  it('asks /auth/me when the refresh response has no user', async () => {
    mockRefresh.mockResolvedValue({ accessToken: 'token', user: null })
    mockGet.mockResolvedValue({ data: { id: 1, username: 'alice' } })

    render(<AuthProvider><Child /></AuthProvider>)

    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello alice'))
    expect(mockGet).toHaveBeenCalledWith('/auth/me')
  })

  it('takes the user from the login response without asking /auth/me', async () => {
    mockRefresh.mockRejectedValue(new Error('no session'))
    let ctx
    function Grab() { ctx = useAuth(); return null }
    render(<AuthProvider><Child /><Grab /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('anonymous'))
    mockPost.mockResolvedValueOnce({ data: { user: { id: 2, username: 'bob' }, accessToken: 'TOK', expiresInSeconds: 1800 } })

    await act(async () => { await ctx.login('bob', 'pw') })

    expect(screen.getByTestId('child')).toHaveTextContent('hello bob')
    expect(mockGet).not.toHaveBeenCalled()
  })

  it('renders anonymously when there is no session, without calling /auth/me', async () => {
    mockRefresh.mockRejectedValue(httpError(401))

    render(<AuthProvider><Child /></AuthProvider>)

    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('anonymous'))
    expect(mockGet).not.toHaveBeenCalled()
  })

  it('clears the user when api.js reports auth:expired', async () => {
    mockRefresh.mockResolvedValue('token')
    mockGet.mockResolvedValue({ data: { id: 1, username: 'alice' } })

    render(<AuthProvider><Child /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello alice'))

    act(() => { window.dispatchEvent(new Event('auth:expired')) })

    expect(screen.getByTestId('child')).toHaveTextContent('anonymous')
    expect(mockSetAccessToken).toHaveBeenLastCalledWith(null)
  })

  it('logout clears local state even when the request fails', async () => {
    mockRefresh.mockResolvedValue('token')
    mockGet.mockResolvedValue({ data: { id: 1, username: 'alice' } })
    mockPost.mockRejectedValue(new Error('Network Error'))

    render(<AuthProvider><Child /><LogoutButton /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello alice'))

    await act(async () => { screen.getByText('logout').click() })

    expect(screen.getByTestId('child')).toHaveTextContent('anonymous')
    expect(mockSetAccessToken).toHaveBeenLastCalledWith(null)
  })

  it('fetchMe keeps the user on a non-401 failure', async () => {
    mockRefresh.mockResolvedValue('token')
    mockGet.mockResolvedValueOnce({ data: { id: 1, username: 'alice' } })

    let ctx
    function Grab() { ctx = useAuth(); return null }
    render(<AuthProvider><Child /><Grab /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('hello alice'))

    mockGet.mockRejectedValueOnce(httpError(500))
    await act(async () => { await ctx.fetchMe() })
    expect(screen.getByTestId('child')).toHaveTextContent('hello alice')

    mockGet.mockRejectedValueOnce(httpError(401))
    await act(async () => { await ctx.fetchMe() })
    expect(screen.getByTestId('child')).toHaveTextContent('anonymous')
  })

  it('login stores the access token and loads the user', async () => {
    mockRefresh.mockRejectedValue(new Error('no session'))
    mockPost.mockResolvedValue({ data: { accessToken: 'tok', extra: 1 } })
    mockGet.mockResolvedValue({ data: { id: 2, username: 'bob' } })
    let ctx
    function Grab() { ctx = useAuth(); return null }
    render(<AuthProvider><Child /><Grab /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('anonymous'))

    let result
    await act(async () => { result = await ctx.login('bob', 'pw') })

    expect(mockPost).toHaveBeenCalledWith('/auth/login', { username: 'bob', password: 'pw' })
    expect(mockSetAccessToken).toHaveBeenCalledWith('tok')
    expect(result).toEqual({ accessToken: 'tok', extra: 1 })
    expect(screen.getByTestId('child')).toHaveTextContent('hello bob')
  })

  it('login stores the camelCase accessToken of the auth result', async () => {
    mockRefresh.mockRejectedValue(new Error('no session'))
    mockGet.mockResolvedValue({ data: { id: 2, username: 'bob' } })
    let ctx
    function Grab() { ctx = useAuth(); return null }
    render(<AuthProvider><Child /><Grab /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('anonymous'))
    mockPost.mockResolvedValueOnce({ data: { user: { id: 2, username: 'bob' }, accessToken: 'TOK', expiresInSeconds: 1800 } })

    await act(async () => { await ctx.login('bob', 'pw') })

    expect(mockSetAccessToken.mock.calls).toEqual([['TOK']])
  })

  it('login stores no token when the response has none', async () => {
    mockRefresh.mockRejectedValue(new Error('no session'))
    mockGet.mockResolvedValue({ data: { id: 2, username: 'bob' } })
    let ctx
    function Grab() { ctx = useAuth(); return null }
    render(<AuthProvider><Child /><Grab /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('child')).toHaveTextContent('anonymous'))
    mockPost.mockResolvedValueOnce({ data: {} })

    await act(async () => { await ctx.login('bob', 'pw') })

    expect(mockSetAccessToken).not.toHaveBeenCalledWith(expect.any(String))
  })

  it('register posts the credentials and returns the response body', async () => {
    mockRefresh.mockRejectedValue(new Error('no session'))
    mockPost.mockResolvedValue({ data: { id: 3 } })
    let ctx
    function Grab() { ctx = useAuth(); return null }
    render(<AuthProvider><Grab /></AuthProvider>)
    await waitFor(() => expect(ctx.loading).toBe(false))

    const result = await ctx.register('carol', 'pw')

    expect(mockPost).toHaveBeenCalledWith('/auth/register', { username: 'carol', password: 'pw' })
    expect(result).toEqual({ id: 3 })
  })
})
