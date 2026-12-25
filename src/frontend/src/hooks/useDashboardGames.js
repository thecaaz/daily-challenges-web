import { useEffect } from 'react'
import { getGames } from '../api/games'
import { onFavoriteChange } from '../utils/favoriteEvents'
import useAsyncData from './useAsyncData'

const NO_GAMES = Object.freeze([])

/**
 * All games with the viewer's favourite and submitted flags, for the
 * dashboard. Reloads after a favourite change is confirmed or rolled back
 * (optimistic events are ignored) and keeps the old list visible meanwhile.
 *
 * @param {number|undefined} userId - reload when it changes.
 * @param {{ enabled: boolean }} options - false while auth is still loading.
 * @returns {{ games: object[], isLoaded: boolean, reload: () => void }}
 */
export default function useDashboardGames(userId, { enabled }) {
  const canLoad = enabled && userId != null
  const { data, refetch } = useAsyncData(() => (canLoad ? getGames() : NO_GAMES), [canLoad, userId])

  useEffect(() => {
    if (!canLoad) return undefined
    return onFavoriteChange(change => {
      if (!change.optimistic) refetch()
    })
  }, [canLoad, refetch])

  return { games: data ?? NO_GAMES, isLoaded: data !== null, reload: refetch }
}
