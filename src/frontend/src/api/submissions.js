import api from './index'

const MAX_PAGE_SIZE = 100

/**
 * Up to 100 submissions of `gameId` on `scoringDay` (yyyy-MM-dd), ranked when
 * the caller may see the scores: the SubmissionPageDto `{ items, scoresHidden, totalCount, … }`.
 *
 * @returns {Promise<object>}
 */
export function getScoringDaySubmissions(gameId, scoringDay) {
  return api
    .get(`/submissions/game/${gameId}`, { params: { scoringDay, pageSize: MAX_PAGE_SIZE } })
    .then(response => response.data)
}
