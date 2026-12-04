// The requests the load tests make, written once. Each request carries a `name` tag, so k6 and Grafana
// group them by endpoint instead of by full URL.
import http from 'k6/http'
import { check } from 'k6'

export const BASE_URL = __ENV.BASE_URL || 'http://backend:5000'
export const PASSWORD = 'load-test-password'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const screenshot = open('../fixtures/screenshot.webp', 'b')
const thumbnail = open('../fixtures/thumbnail.webp', 'b')

export function authHeaders(token) {
  return { Authorization: `Bearer ${token}` }
}

export function registerRequest(username, name = 'register') {
  return {
    method: 'POST',
    url: `${BASE_URL}/api/auth/register`,
    body: JSON.stringify({ username, password: PASSWORD }),
    params: { headers: JSON_HEADERS, tags: { name } },
  }
}

export function loginRequest(username, name = 'login') {
  return {
    method: 'POST',
    url: `${BASE_URL}/api/auth/login`,
    body: JSON.stringify({ username, password: PASSWORD }),
    params: { headers: JSON_HEADERS, tags: { name } },
  }
}

export function login(username) {
  const { method, url, body, params } = loginRequest(username)
  const response = http.request(method, url, body, params)
  check(response, { 'login: 200': r => r.status === 200 })
  return response
}

/** The four requests the dashboard page makes when it opens, sent in parallel like a browser does. */
export function dashboardView(token) {
  const get = (path, name) => ({
    method: 'GET',
    url: `${BASE_URL}${path}`,
    params: { headers: authHeaders(token), tags: { name } },
  })
  const responses = http.batch([
    get('/api/auth/me', 'auth/me'),
    get('/api/dashboard', 'dashboard'),
    get('/api/games', 'games'),
    get('/api/notifications/unread-count', 'notifications/unread-count'),
  ])
  check(responses, { 'dashboard view: all 200': rs => rs.every(r => r.status === 200) })
  return responses
}

/** A submission like the Submit page sends it: score, screenshot (~120 KB, the production average) and thumbnail. */
export function submit(token, gameId, score, name = 'submission') {
  const response = http.post(
    `${BASE_URL}/api/submissions`,
    {
      gameId: String(gameId),
      score: String(score),
      screenshot: http.file(screenshot, 'screenshot.webp', 'image/webp'),
      thumbnail: http.file(thumbnail, 'thumbnail.webp', 'image/webp'),
    },
    { headers: authHeaders(token), tags: { name } },
  )
  if (name !== 'setup') check(response, { 'submission: 201': r => r.status === 201 })
  return response
}

export function gameIds(token) {
  const response = http.get(`${BASE_URL}/api/games`, { headers: authHeaders(token), tags: { name: 'setup' } })
  if (response.status !== 200) throw new Error(`GET /api/games answered ${response.status}`)
  const ids = response.json().map(game => game.id)
  if (ids.length === 0) throw new Error('The database has no games. Seed it first, see loadtest/README.md.')
  return ids
}

export function sendFriendRequest(token, targetUserId) {
  return http.post(`${BASE_URL}/api/friends/requests`, JSON.stringify({ targetUserId }), {
    headers: { ...JSON_HEADERS, ...authHeaders(token) },
    tags: { name: 'setup' },
  })
}

export function acceptFriendRequest(token, requestId) {
  return http.post(`${BASE_URL}/api/friends/requests/${requestId}/accept`, null, {
    headers: authHeaders(token),
    tags: { name: 'setup' },
  })
}
