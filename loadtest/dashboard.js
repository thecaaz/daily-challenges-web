// Dashboard page views per second, climbing in steps. One view is four GETs at once: /auth/me, /dashboard,
// /games and /notifications/unread-count, so the request rate is four times the view rate.
// Your prediction: 200 req/s at p95 < 500 ms, limited by CPU.
import { dashboardView, gameIds, submit } from './lib/api.js'
import { stepOptions } from './lib/steps.js'
import { userPool } from './lib/users.js'

const POOL_SIZE = 200
const GAMES_PER_USER = 2

export const options = {
  setupTimeout: '10m',
  scenarios: {
    dashboard: stepOptions({ rates: [5, 10, 20, 40, 60, 80, 100, 150], stepSeconds: 60, maxVUs: 600 }),
  },
  thresholds: {
    'http_req_duration{name:dashboard}': ['p(95)<500'],
    'http_req_failed{scenario:dashboard}': ['rate<0.01'],
  },
}

/** Each pool user submits to two of today's games (once a day; repeats answer 409), so friends have activity. */
export function setup() {
  const users = userPool(POOL_SIZE)
  const games = gameIds(users[0].token)
  users.forEach((user, i) => {
    for (let g = 0; g < GAMES_PER_USER; g++) submit(user.token, games[(i + g) % games.length], 1000 + i, 'setup')
  })
  return { tokens: users.map(user => user.token) }
}

export default function ({ tokens }) {
  dashboardView(tokens[Math.floor(Math.random() * tokens.length)])
}
