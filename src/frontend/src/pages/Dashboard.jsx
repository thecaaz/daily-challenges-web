import React, { Suspense, lazy, useCallback, useMemo, useState } from 'react'
import { Box, Alert, Skeleton } from '@mui/material'
import useRequireAuth from '../hooks/useRequireAuth'
import useDashboard from '../hooks/useDashboard'
import useDashboardGames from '../hooks/useDashboardGames'
import usePlayableFavorites from '../hooks/usePlayableFavorites'
import useScoringDayRollover from '../hooks/useScoringDayRollover'
import useNow from '../hooks/useNow'
import useOrbitPlan from '../hooks/useOrbitPlan'
import useLaunchSequence from '../hooks/useLaunchSequence'
import AppButton from '../components/ui/AppButton'
import MissionSkeleton from '../components/missionControl/MissionSkeleton'
import Telemetry from '../components/missionControl/Telemetry'
import CountdownBoard from '../components/missionControl/CountdownBoard'
import LaunchSequence from '../components/missionControl/LaunchSequence'
import CrewPanel from '../components/missionControl/CrewPanel'
import { YourRanksPanel, CommsPanel, TrafficPanel } from '../components/missionControl/LogPanels'
import { area, missionGridSx } from '../components/missionControl/missionLayout'
import { selectDialGames } from '../utils/dialGames'
import { buildMissionGames, pendingFavoritesOf } from '../utils/missionGames'

const MAP_TICK_MS = 30 * 1000

/** The orbit map draws a lot of SVG, so it stays out of the first-visit bundle. */
const OrbitMapPanel = lazy(() => import('../components/missionControl/OrbitMapPanel'))

export default function Dashboard() {
  const { user, loading: authLoading } = useRequireAuth()
  const favorites = usePlayableFavorites(user?.id, { enabled: !authLoading })
  const { summary, loading, error, retry } = useDashboard(user?.id)
  const { games, isLoaded: areGamesLoaded, reload: reloadGames } = useDashboardGames(user?.id, { enabled: !authLoading })
  const now = useNow(MAP_TICK_MS)
  const mission = useMission(games, summary, now)
  const plan = useOrbitPlan(mission.missionGames)
  const [pickedId, setPickedId] = useState(null)
  const launch = useLaunchSequence(plan.get(favorites.playable[0]?.id) ?? null)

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

  const selected = mission.byId.get(pickedId) ?? pendingFavoritesOf(mission.missionGames)[0] ?? mission.missionGames[0] ?? null

  return (
    <Box>
      <Telemetry summary={summary} />
      <Box sx={missionGridSx}>
        <Box sx={area('board')}>
          <CountdownBoard missionGames={mission.missionGames} selectedId={selected?.id} onSelect={setPickedId} />
        </Box>
        <Box sx={area('map')}>
          <Suspense fallback={<Skeleton variant="rectangular" height={640} />}>
            <OrbitMapPanel missionGames={mission.missionGames} plan={plan} selected={selected} onSelect={setPickedId} launch={launch} now={now} viewerId={user?.id} friends={summary.friends} />
          </Suspense>
        </Box>
        <Box sx={area('launch')}>
          <LaunchSequence favoriteGames={mission.favoriteGames} favorites={favorites} launch={launch} now={now} />
        </Box>
        <Box sx={area('crew')}><CrewPanel friends={summary.friends} /></Box>
        <Box sx={area('reports')}><YourRanksPanel ranks={summary.userTodayRanks} entryOf={mission.entryOf} /></Box>
        <Box sx={area('comms')}><CommsPanel friendActivity={summary.friendActivity} entryOf={mission.entryOf} /></Box>
        <Box sx={area('traffic')}><TrafficPanel recentGames={summary.recentGames} entryOf={mission.entryOf} now={now} /></Box>
      </Box>
    </Box>
  )
}

function useMission(games, summary, now) {
  const recentGames = summary?.recentGames
  const ranks = summary?.userTodayRanks
  return useMemo(() => {
    const playerCountByGameId = new Map((recentGames ?? []).map(activity => [activity.game.id, activity.todayCount]))
    const rankByGameId = new Map((ranks ?? []).map(rank => [rank.gameId, rank]))
    const missionGames = buildMissionGames(selectDialGames(games, new Set(playerCountByGameId.keys())), { rankByGameId, playerCountByGameId }, now)
    const byId = new Map(missionGames.map(entry => [entry.id, entry]))
    const gameById = new Map(games.map(game => [game.id, game]))
    const entryOf = (gameId, fallbackGame) => byId.get(gameId) ?? entryForGame(gameById.get(gameId) ?? fallbackGame)
    return { missionGames, byId, entryOf, favoriteGames: games.filter(game => game.isFavorite) }
  }, [games, recentGames, ranks, now])
}

function entryForGame(game) {
  return { id: game.id, game, isLanded: Boolean(game.hasSubmittedForLatest) }
}
