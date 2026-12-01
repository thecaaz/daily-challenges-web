import { useAuth } from '../contexts/AuthContext'
import useHeadToHead from './useHeadToHead'

function isBetweenTwoUsers(first, second) {
  return Boolean(first?.userId && second?.userId && first.userId !== second.userId)
}

/**
 * The series record behind two compared submissions, from the first
 * submitter's point of view: their record in the submissions' game (null when
 * they never met there) and overall. `series` is null unless the submissions
 * belong to two different registered users who have met at least once.
 *
 * @returns {{ series: { headToHead: object, gameRecord: object|null, viewerId: number|null }|null }}
 */
export default function useSeriesRecord(first, second) {
  const auth = useAuth()
  const hasTwoUsers = isBetweenTwoUsers(first, second)
  const { headToHead } = useHeadToHead(hasTwoUsers ? first.userId : null, hasTwoUsers ? second.userId : null)

  if (!headToHead || headToHead.record.meetings === 0) return { series: null }

  const gameRecord = headToHead.games.find(game => game.gameId === first.gameId) ?? null
  return { series: { headToHead, gameRecord, viewerId: auth?.user?.id ?? null } }
}
