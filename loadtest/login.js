// Logins per second, climbing in steps. Each login checks a BCrypt hash (CPU) and reads one user row.
// Your prediction: 42 logins/s at p95 < 1200 ms, limited by CPU.
import { login } from './lib/api.js'
import { stepOptions } from './lib/steps.js'
import { userPool } from './lib/users.js'

const POOL_SIZE = 50

export const options = {
  setupTimeout: '5m',
  scenarios: {
    login: stepOptions({ rates: [5, 10, 20, 30, 40, 50, 60, 80], stepSeconds: 60, maxVUs: 400 }),
  },
  thresholds: {
    'http_req_duration{name:login}': ['p(95)<1200'],
    'http_req_failed{name:login}': ['rate<0.01'],
  },
}

export function setup() {
  return { usernames: userPool(POOL_SIZE).map(user => user.username) }
}

export default function ({ usernames }) {
  login(usernames[Math.floor(Math.random() * usernames.length)])
}
