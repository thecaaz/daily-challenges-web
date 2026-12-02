import React, { Suspense, lazy, useCallback, useMemo } from 'react'
import { Box, Alert } from '@mui/material'
import useRequireAuth from '../hooks/useRequireAuth'
import useDashboard from '../hooks/useDashboard'
import useDashboardGames from '../hooks/useDashboardGames'
import usePlayableFavorites from '../hooks/usePlayableFavorites'
import useScoringDayRollover from '../hooks/useScoringDayRollover'
import AppButton from '../components/ui/AppButton'
import DashboardSkeleton, { DialSkeleton } from '../components/dashboard/DashboardSkeleton'
import TodayHeader from '../components/dashboard/TodayHeader'
import DashboardStats from '../components/dashboard/DashboardStats'
import DashboardSections from '../components/dashboard/DashboardSections'
import FavoritesCard from '../components/dashboard/FavoritesCard'
import RanksCard from '../components/dashboard/RanksCard'
import FriendsCard from '../components/dashboard/FriendsCard'
import { dashboardColumnSx, dashboardLayoutSx, sideColumnSx } from '../components/dashboard/dashboardLayout'
import { selectDialGames } from '../utils/dialGames'

/** The dial draws SVG and loads today's tables, so it stays out of the first-visit bundle. */
const SocialDialCard = lazy(() => import('../components/dashboard/socialDial/SocialDialCard'))

export default function Dashboard() {
  const { user, loading: authLoading } = useRequireAuth()
  const favorites = usePlayableFavorites(user?.id, { enabled: !authLoading })
  const { summary, loading, error, retry } = useDashboard(user?.id)
  const { games, isLoaded: areGamesLoaded, reload: reloadGames } = useDashboardGames(user?.id, { enabled: !authLoading })
  const view = useDashboardView(games, summary)

  const reloadFavorites = favorites.reload
  const loadNewScoringDay = useCallback(() => {
    reloadGames()
    retry()
    reloadFavorites()
  }, [reloadGames, retry, reloadFavorites])
  useScoringDayRollover(games, loadNewScoringDay)

  if (loading) return <DashboardSkeleton />

  if (error || !summary) {
    return (
      <Alert severity="error" action={<AppButton color="inherit" size="small" onClick={retry}>Retry</AppButton>}>
        Could not load the dashboard.
      </Alert>
    )
  }

  return (
    <Box sx={{ maxWidth: 1360, mx: 'auto' }}>
      <TodayHeader favorites={favorites} />
      <DashboardStats summary={summary} />
      <Box sx={dashboardLayoutSx}>
        <Box sx={dashboardColumnSx}>
          {areGamesLoaded
            ? <Suspense fallback={<DialSkeleton />}>
                <SocialDialCard games={view.dialGames} viewerId={user?.id} friends={summary.friends} ranks={summary.userTodayRanks} />
              </Suspense>
            : <DialSkeleton />}
          <DashboardSections summary={summary} />
        </Box>
        <Box component="aside" sx={sideColumnSx}>
          {areGamesLoaded && <FavoritesCard favoriteGames={view.favoriteGames} playerCountByGameId={view.playerCountByGameId} />}
          <RanksCard ranks={summary.userTodayRanks} gameById={view.gameById} />
          <FriendsCard friends={summary.friends} />
        </Box>
      </Box>
    </Box>
  )
}

function useDashboardView(games, summary) {
  const recentGames = summary?.recentGames
  return useMemo(() => {
    const playerCountByGameId = new Map((recentGames ?? []).map(activity => [activity.game.id, activity.todayCount]))
    return {
      dialGames: selectDialGames(games, new Set(playerCountByGameId.keys())),
      favoriteGames: games.filter(game => game.isFavorite),
      gameById: new Map(games.map(game => [game.id, game])),
      playerCountByGameId,
    }
  }, [games, recentGames])
}
