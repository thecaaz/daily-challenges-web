import { msUntilReset, scoringWindowOf } from './scoringWindow'

const MS_PER_HOUR = 60 * 60 * 1000

/**
 * The games on Mission Control with what every panel needs about them right
 * now: time left, whether the viewer landed (played) today, their rank and
 * how many played. Games without a scoring window are left out.
 *
 * @param {object[]} games - GameDto list (e.g. selectDialGames).
 * @param {{ rankByGameId: Map<number, object>, playerCountByGameId: Map<number, number> }} today
 * @param {Date} now
 */
export function buildMissionGames(games, { rankByGameId, playerCountByGameId }, now) {
  return games
    .map(game => ({ game, window: scoringWindowOf(game) }))
    .filter(entry => entry.window !== null)
    .map(({ game, window }) => {
      const msLeft = msUntilReset(window, now)
      return {
        id: game.id,
        game,
        window,
        msLeft,
        hoursLeft: msLeft / MS_PER_HOUR,
        isLanded: Boolean(game.hasSubmittedForLatest),
        isFavorite: Boolean(game.isFavorite),
        rank: rankByGameId.get(game.id) ?? null,
        playerCount: playerCountByGameId.get(game.id) ?? 0,
      }
    })
}

/** Favourites still to play, soonest reset first. */
export const pendingFavoritesOf = missionGames => missionGames.filter(entry => entry.isFavorite && !entry.isLanded).sort(byReset)

/** Games on the map that are neither favourites nor played yet. */
export const otherPendingOf = missionGames => missionGames.filter(entry => !entry.isFavorite && !entry.isLanded).sort(byReset)

/** Games the viewer played today, best rank first. */
export const landedOf = missionGames => missionGames.filter(entry => entry.isLanded).sort(byRank)

const byReset = (a, b) => a.msLeft - b.msLeft
const byRank = (a, b) => (a.rank?.rank ?? Infinity) - (b.rank?.rank ?? Infinity)

/** "↑ Higher wins" or "↓ Lower wins". */
export function describeRule(rankingMode) {
  return rankingMode === 'lowest' ? '↓ Lower wins' : '↑ Higher wins'
}
