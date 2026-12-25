import React, { Suspense, lazy, useCallback, useEffect } from 'react'
import { Box, Alert } from '@mui/material'
import useRequireAuth from '../hooks/useRequireAuth'
import useDashboard from '../hooks/useDashboard'
import useDashboardGames from '../hooks/useDashboardGames'
import useDocumentTitle from '../hooks/useDocumentTitle'
import usePlayableFavorites from '../hooks/usePlayableFavorites'
import useScoringDayRollover from '../hooks/useScoringDayRollover'
import AppButton from '../components/ui/AppButton'
import MissionSkeleton from '../components/missionControl/MissionSkeleton'
import { visuallyHiddenSx } from '../styles/visuallyHidden'

const PAGE_TITLE = 'Mission Control'
const loadConsole = () => import('../components/missionControl/MissionConsole')

/** The console is most of the home page's code, so it stays out of the first-visit bundle. */
const MissionConsole = lazy(loadConsole)

/** Rendering the console asks for it again and shows the error, if there still is one. */
const ignoreFailedPreload = () => {}

export default function Dashboard() {
  const { user, loading: authLoading } = useRequireAuth()
  const favorites = usePlayableFavorites(user?.id, { enabled: !authLoading })
  const { summary, loading, error, retry } = useDashboard(user?.id)
  const { games, isLoaded: areGamesLoaded, reload: reloadGames } = useDashboardGames(user?.id, { enabled: !authLoading })
  useDocumentTitle(PAGE_TITLE)

  useEffect(() => { loadConsole().catch(ignoreFailedPreload) }, [])

  const reloadFavorites = favorites.reload
  const loadNewScoringDay = useCallback(() => {
    reloadGames()
    retry()
    reloadFavorites()
  }, [reloadGames, retry, reloadFavorites])
  useScoringDayRollover(games, loadNewScoringDay)

  if (loading || !areGamesLoaded) return <MissionSkeleton />

  if (error || !summary) {
    return (
      <Alert severity="error" action={<AppButton color="inherit" size="small" onClick={retry}>Retry</AppButton>}>
        Could not load the dashboard.
      </Alert>
    )
  }

  return (
    <>
      <Box component="h1" sx={visuallyHiddenSx}>{PAGE_TITLE}</Box>
      <Suspense fallback={<MissionSkeleton />}>
        <MissionConsole user={user} summary={summary} games={games} favorites={favorites} />
      </Suspense>
    </>
  )
}
