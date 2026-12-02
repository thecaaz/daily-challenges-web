import { scoringWindowOf } from './scoringWindow'

/**
 * The games that get a tab on the social dial: favourites, games the viewer
 * played today and games anyone played today. Ordered by reset, soonest first,
 * so the most urgent race is on the left. Games without a scoring window are left out.
 *
 * @param {object[]} games - GameDto list from /games.
 * @param {Set<number>} activeGameIds - games with submissions today.
 */
export function selectDialGames(games, activeGameIds) {
  return games
    .filter(game => game.isFavorite || game.hasSubmittedForLatest || activeGameIds.has(game.id))
    .map(game => ({ game, window: scoringWindowOf(game) }))
    .filter(entry => entry.window !== null)
    .sort((a, b) => a.window.end - b.window.end)
    .map(entry => entry.game)
}

/** The tab shown first: the favourite still to play that resets soonest, else the first tab. */
export function defaultDialGame(dialGames) {
  return dialGames.find(game => game.isFavorite && !game.hasSubmittedForLatest) ?? dialGames[0] ?? null
}
