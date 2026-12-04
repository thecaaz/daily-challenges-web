// Creates the test users in a test's setup, before the measured part starts. Registration and login run
// BCrypt, so they go out in parallel batches to keep setup short.
import http from 'k6/http'
import { acceptFriendRequest, loginRequest, registerRequest, sendFriendRequest } from './api.js'

const BATCH_SIZE = 16
const USERNAME_TAKEN = 409

/**
 * Users `<prefix>0`, `<prefix>1`, ... with their access tokens. A user that already exists from an earlier
 * run is only logged in, so a fixed prefix reuses the same users across runs. Each new user befriends
 * the `friendsPerUser` users before it, which fills the dashboard's friend activity.
 *
 * @returns {{ username: string, id: number, token: string }[]}
 */
export function createUsers(prefix, count, friendsPerUser = 0) {
  const usernames = Array.from({ length: count }, (_, i) => `${prefix}${i}`)
  const users = []
  const isNew = []
  for (let start = 0; start < count; start += BATCH_SIZE) {
    const batch = usernames.slice(start, start + BATCH_SIZE)
    const registered = expectAll(http.batch(batch.map(username => registerRequest(username, 'setup'))), [200, USERNAME_TAKEN])
    const loggedIn = expectAll(http.batch(batch.map(username => loginRequest(username, 'setup'))), [200])
    batch.forEach((username, i) => {
      const { user, accessToken } = loggedIn[i].json()
      users.push({ username, id: user.id, token: accessToken })
      isNew.push(registered[i].status === 200)
    })
  }
  users.forEach((user, i) => {
    if (!isNew[i]) return
    for (let k = 1; k <= friendsPerUser && i - k >= 0; k++) befriend(user, users[i - k])
  })
  return users
}

function expectAll(responses, statuses) {
  const failed = responses.find(response => !statuses.includes(response.status))
  if (failed) throw new Error(`Setup failed: ${failed.request.method} ${failed.url} answered ${failed.status} ${failed.body}`)
  return responses
}

function befriend(sender, receiver) {
  const request = sendFriendRequest(sender.token, receiver.id)
  if (request.status !== 200) return
  acceptFriendRequest(receiver.token, request.json().id)
}

/** Usernames are at most 32 characters; this keeps a run's prefix short and unique. */
export function runPrefix(name) {
  return `lt_${name}_${Date.now().toString(36)}_`
}

/** The users the login and dashboard tests share, kept across runs: three friends each. */
export function userPool(count) {
  return createUsers('lt_pool_', count, 3)
}
