import { useMemo } from 'react'
import { buildMissionGames } from '../utils/missionGames'

/**
 * The games on Mission Control right now, from the dashboard summary and the
 * game list. `entryOf(gameId, fallbackGame)` finds one for the log panels,
 * which may name games that are not on the map.
 *
 * @returns {{ missionGames: object[], byId: Map<number, object>, favoriteGames: object[], entryOf: (gameId: number, fallbackGame: object) => object }}
 */
export default function useMission(games, summary, now) {
  const { recentGames, userTodayRanks } = summary
  return useMemo(() => {
    const today = {
      playerCountByGameId: new Map(recentGames.map(activity => [activity.game.id, activity.todayCount])),
      rankByGameId: new Map(userTodayRanks.map(rank => [rank.gameId, rank])),
    }
    const missionGames = buildMissionGames(games, today, now)
    const byId = new Map(missionGames.map(entry => [entry.id, entry]))
    const gameById = new Map(games.map(game => [game.id, game]))
    const entryOf = (gameId, fallbackGame) => byId.get(gameId) ?? entryForGame(gameById.get(gameId) ?? fallbackGame)
    return { missionGames, byId, entryOf, favoriteGames: games.filter(game => game.isFavorite) }
  }, [games, recentGames, userTodayRanks, now])
}

function entryForGame(game) {
  return { id: game.id, game, isLanded: Boolean(game.hasSubmittedForLatest) }
}
