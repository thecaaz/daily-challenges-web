// Submissions per second, climbing in steps. Each one uploads a screenshot and a thumbnail and writes them,
// the submission and the XP award into SQLite, which lets one writer at a time.
// Your prediction: 16 submissions/s at p95 < 1200 ms, limited by the upload and SQLite's write lock.
//
// A user submits once per game and day, so every run registers fresh users: enough for each iteration to get
// its own user and game. Consecutive iterations go to different users, like real submissions do.
import exec from 'k6/execution'
import { gameIds, submit } from './lib/api.js'
import { plannedIterations, stepOptions } from './lib/steps.js'
import { createUsers, runPrefix } from './lib/users.js'

const scenario = stepOptions({ rates: [2, 5, 10, 15, 20, 30, 40], stepSeconds: 60, maxVUs: 300 })
const SPARE = 1.1

export const options = {
  setupTimeout: '15m',
  scenarios: { submission: scenario },
  thresholds: {
    'http_req_duration{name:submission}': ['p(95)<1200'],
    'http_req_failed{name:submission}': ['rate<0.01'],
  },
}

export function setup() {
  const probe = createUsers(runPrefix('probe'), 1)[0]
  const games = gameIds(probe.token)
  const userCount = Math.ceil((plannedIterations(scenario) * SPARE) / games.length)
  const users = createUsers(runPrefix('sub'), userCount)
  return { tokens: users.map(user => user.token), games }
}

export default function ({ tokens, games }) {
  const i = exec.scenario.iterationInTest
  const game = Math.floor(i / tokens.length)
  if (game >= games.length) exec.test.abort('Ran out of user and game pairs; raise SPARE in submission.js.')
  submit(tokens[i % tokens.length], games[game], 1000 + (i % 9000))
}
