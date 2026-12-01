import { getHeadToHead } from '../api/headToHead'
import useAsyncData from './useAsyncData'

/**
 * The head-to-head record of `userId` against `opponentId`. Nothing is loaded
 * unless both are set and differ. A failed lookup yields no record, so callers
 * show no head-to-head section rather than an error.
 *
 * @returns {{ headToHead: object|null, loading: boolean }}
 */
export default function useHeadToHead(userId, opponentId) {
  const canLoad = userId != null && opponentId != null && userId !== opponentId
  const { data, loading, error } = useAsyncData(
    () => (canLoad ? getHeadToHead(userId, opponentId) : null),
    [userId, opponentId],
  )

  if (!canLoad) return { headToHead: null, loading: false }
  return { headToHead: error ? null : data, loading }
}
