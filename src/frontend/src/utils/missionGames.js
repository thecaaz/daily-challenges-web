import { msUntilReset, scoringWindowOf } from './scoringWindow'

const MS_PER_HOUR = 60 * 60 * 1000

/**
 * The games on Mission Control with what every panel needs about them right
 * now: time left, whether the viewer landed (played) today, their rank and
 * how many played. Ordered by reset, soonest first. Shown are favourites,
 * games the viewer played today and games anyone played today; someone
 * without favourites sees every game, to pick from. Games without a scoring
 * window are left out.
 *
 * @param {object[]} games - GameDto list from /games.
 * @param {{ rankByGameId: Map<number, object>, playerCountByGameId: Map<number, number> }} today
 * @param {Date} now
 */
export function buildMissionGames(games, { rankByGameId, playerCountByGameId }, now) {
  const hasFavorites = games.some(game => game.isFavorite)
  const isShown = game => !hasFavorites || game.isFavorite || game.hasSubmittedForLatest || playerCountByGameId.has(game.id)
  return games
    .filter(isShown)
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
    .sort(byReset)
}

/** Favourites still to play, soonest reset first. */
export const pendingFavoritesOf = missionGames => missionGames.filter(entry => entry.isFavorite && !entry.isLanded)

/** Games on the map that are neither favourites nor played yet, soonest reset first. */
export const otherPendingOf = missionGames => missionGames.filter(entry => !entry.isFavorite && !entry.isLanded)

/** Games the viewer played today, best rank first. */
export const landedOf = missionGames => missionGames.filter(entry => entry.isLanded).sort(byRank)

/** The game the map locks on by itself: the favourite to play that resets first, else the first game to play, else any. */
export function defaultTargetOf(missionGames) {
  return pendingFavoritesOf(missionGames)[0] ?? otherPendingOf(missionGames)[0] ?? missionGames[0] ?? null
}

const byReset = (a, b) => a.msLeft - b.msLeft
const byRank = (a, b) => (a.rank?.rank ?? Infinity) - (b.rank?.rank ?? Infinity)

/** "↑ Higher wins" or "↓ Lower wins". */
export function describeRule(rankingMode) {
  return rankingMode === 'lowest' ? '↓ Lower wins' : '↑ Higher wins'
}
