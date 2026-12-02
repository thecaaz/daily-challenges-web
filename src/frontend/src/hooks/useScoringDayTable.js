import { useMemo } from 'react'
import { getScoringDaySubmissions } from '../api/submissions'
import { buildDayTable } from '../utils/dayTable'
import useAsyncData from './useAsyncData'

const EMPTY_TABLE = Object.freeze({ rows: Object.freeze([]), isRanked: false })

/**
 * Today's table of one game: who played, when, and (once the viewer may see
 * them) their scores and ranks. A failed load shows an empty table with
 * `error` set; the dial then just shows nobody.
 *
 * @param {object|null} game - GameDto with `currentScoringDay`.
 * @param {{ viewerId: number|null, friendIds: Set<number> }} people
 * @returns {{ table: { rows: object[], isRanked: boolean }, scoresHidden: boolean, totalCount: number, loading: boolean, error: boolean }}
 */
export default function useScoringDayTable(game, { viewerId, friendIds }) {
  const gameId = game?.id ?? null
  const scoringDay = game?.currentScoringDay ?? null
  const { data, loading, error } = useAsyncData(
    () => (gameId != null && scoringDay ? getScoringDaySubmissions(gameId, scoringDay) : null),
    [gameId, scoringDay],
  )

  const items = data?.items
  const table = useMemo(
    () => (items ? buildDayTable(items, { viewerId, friendIds }) : EMPTY_TABLE),
    [items, viewerId, friendIds],
  )

  return {
    table,
    scoresHidden: Boolean(data?.scoresHidden),
    totalCount: data?.totalCount ?? table.rows.length,
    loading,
    error,
  }
}
