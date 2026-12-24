import React, { useMemo, useRef, useState } from 'react'
import { Box, useMediaQuery } from '@mui/material'
import Telemetry from './Telemetry'
import CountdownBoard from './CountdownBoard'
import OrbitMapPanel from './OrbitMapPanel'
import LaunchSequence from './LaunchSequence'
import CrewPanel from './CrewPanel'
import DuelPanel from './DuelPanel'
import LogTabs from './LogTabs'
import { YourRanksPanel, CommsPanel, TrafficPanel } from './LogPanels'
import { area, missionGridSx, MEDIUM } from './missionLayout'
import useNow from '../../hooks/useNow'
import useMission from '../../hooks/useMission'
import useOrbitPlan from '../../hooks/useOrbitPlan'
import useFreshLandings from '../../hooks/useFreshLandings'
import useLaunchSequence from '../../hooks/useLaunchSequence'
import useScoringDayTable from '../../hooks/useScoringDayTable'
import { defaultTargetOf } from '../../utils/missionGames'

const MAP_TICK_MS = 30 * 1000

/**
 * The home page's console: telemetry, the countdown board, the orbit map
 * locked on one game, the launch sequence, friends and the day's logs. The
 * locked game drives the map's readout and the head-to-head panel.
 *
 * @param {{ user: object, summary: object, games: object[], favorites: object }} props
 */
export default function MissionConsole({ user, summary, games, favorites }) {
  const now = useNow(MAP_TICK_MS)
  const mission = useMission(games, summary, now)
  const plan = useOrbitPlan(mission.missionGames)
  const freshLandingIds = useFreshLandings(mission.missionGames)
  const mapRef = useRef(null)
  const launch = useLaunchSequence(plan.get(favorites.playable[0]?.id) ?? null, mapRef)
  const [pickedId, setPickedId] = useState(null)
  const [previewedId, setPreviewedId] = useState(null)
  const hasLogColumns = useMediaQuery(MEDIUM, { defaultMatches: true })

  const target = mission.byId.get(pickedId) ?? defaultTargetOf(mission.missionGames)
  const friendIds = useMemo(() => new Set(summary.friends.map(friend => friend.userId)), [summary.friends])
  const { table } = useScoringDayTable(target?.game ?? null, { viewerId: user?.id, friendIds })
  const orbit = { missionGames: mission.missionGames, plan, freshLandingIds, launch, now }
  const selection = { targetId: target?.id, previewedId, onSelect: setPickedId, onPreview: setPreviewedId }

  const logs = [
    { key: 'reports', label: 'Your ranks', panel: <YourRanksPanel ranks={summary.userTodayRanks} entryOf={mission.entryOf} /> },
    { key: 'comms', label: 'Comms', panel: <CommsPanel friendActivity={summary.friendActivity} entryOf={mission.entryOf} /> },
    { key: 'traffic', label: 'Traffic', panel: <TrafficPanel recentGames={summary.recentGames} entryOf={mission.entryOf} now={now} /> },
  ]

  return (
    <Box>
      <Telemetry summary={summary} />
      <Box sx={missionGridSx}>
        <Box sx={area('board')}><CountdownBoard missionGames={mission.missionGames} selection={selection} /></Box>
        <Box sx={area('map')}>
          <OrbitMapPanel orbit={orbit} selection={selection} target={target} table={table} mapRef={mapRef} />
        </Box>
        <Box sx={area('launch')}>
          <LaunchSequence favoriteGames={mission.favoriteGames} favorites={favorites} launch={launch} now={now} xpEarnedToday={summary.xpEarnedToday} />
        </Box>
        <Box sx={area('duel')}><DuelPanel viewerId={user?.id} friends={summary.friends} game={target?.game ?? null} table={table} /></Box>
        <Box sx={area('crew')}><CrewPanel friends={summary.friends} /></Box>
        {hasLogColumns
          ? logs.map(log => <Box key={log.key} sx={area(log.key)}>{log.panel}</Box>)
          : <Box sx={area('log')}><LogTabs logs={logs} /></Box>}
      </Box>
    </Box>
  )
}
