import parseUtcDate from './parseUtcDate'
import formatNumber from './formatNumber'

const UNKNOWN_PLAYER = 'Someone'

/**
 * Rows of one game's table for the current scoring day, from its submissions.
 * With ranks (scores visible) rows are ordered by rank, otherwise by when
 * they were submitted. `isFriend` is false for the viewer.
 *
 * @param {object[]} submissions - SubmissionDto items of a single scoring day.
 * @param {{ viewerId: number|null, friendIds: Set<number> }} people
 */
export function buildDayTable(submissions, { viewerId, friendIds }) {
  const rows = submissions.map(submission => toRow(submission, viewerId, friendIds))
  const isRanked = rows.length > 0 && rows.every(row => row.rank != null)
  return { rows: [...rows].sort(isRanked ? byRank : bySubmittedAt), isRanked }
}

function toRow(submission, viewerId, friendIds) {
  const isViewer = viewerId != null && submission.userId === viewerId
  return {
    key: submission.id,
    userId: submission.userId ?? null,
    username: submission.username || UNKNOWN_PLAYER,
    score: submission.score ?? null,
    scoreValue: submission.scoreValue ?? null,
    rank: submission.rank ?? null,
    submittedAt: parseUtcDate(submission.createdAt),
    isViewer,
    isFriend: !isViewer && friendIds.has(submission.userId),
  }
}

const byRank = (a, b) => a.rank - b.rank
const bySubmittedAt = (a, b) => a.submittedAt - b.submittedAt

/** The viewer's own row, or undefined when they have not played. */
export const viewerRowOf = rows => rows.find(row => row.isViewer)

/**
 * One line on where the viewer stands: "812 behind Mira", "3 ahead of Felix",
 * "Mira leads with 47,022", or who has played while scores are still hidden.
 */
export function describeStanding({ rows, isRanked }) {
  if (rows.length === 0) return 'Nobody has played yet'
  if (!isRanked) return `${countPlayers(rows.length)} played so far`

  const leader = rows[0]
  const viewer = viewerRowOf(rows)
  if (!viewer) return `${leader.username} leads with ${formatNumber(leader.score)}`
  if (viewer === leader) {
    const runnerUp = rows[1]
    return runnerUp ? `${scoreGap(viewer, runnerUp)}ahead of ${runnerUp.username}` : 'Only player so far'
  }
  return `${scoreGap(viewer, leader)}behind ${leader.username}`
}

function scoreGap(row, otherRow) {
  if (row.scoreValue == null || otherRow.scoreValue == null) return ''
  const gap = Math.abs(row.scoreValue - otherRow.scoreValue)
  return `${formatNumber(Math.round(gap * 100) / 100)} `
}

export function countPlayers(count) {
  return `${count} ${count === 1 ? 'player' : 'players'}`
}

/** "Highest wins" or "Lowest wins", from a game's rankingMode. */
export function describeRankingMode(rankingMode) {
  return rankingMode === 'lowest' ? 'Lowest wins' : 'Highest wins'
}

/** "Mi" style initials for an avatar. */
export function initialsOf(username) {
  return (username || '?').slice(0, 2).toUpperCase()
}
