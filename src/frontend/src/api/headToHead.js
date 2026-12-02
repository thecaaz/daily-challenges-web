import api from './index'
import apiPath from './apiPath'

/**
 * The lifetime record of `userId` against `opponentId`, from `userId`'s point
 * of view: `{ record, currentRun?, lastMeetingDay?, games }`. Rejects with the
 * HttpError (400 for the same user twice, 404 for an unknown user).
 *
 * @returns {Promise<object>}
 */
export function getHeadToHead(userId, opponentId) {
  return api.get(apiPath`/users/${userId}/head-to-head/${opponentId}`).then(response => response.data)
}
