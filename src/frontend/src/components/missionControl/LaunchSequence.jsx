import React from 'react'
import { Box } from '@mui/material'
import SectionCard from '../ui/SectionCard'
import LaunchQueue from './LaunchQueue'
import MissionComplete from './MissionComplete'
import NoFavorites from './NoFavorites'
import { monoSmallSx } from './missionStyles'

const progressSx = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5, ...monoSmallSx, fontSize: 12 }
const cellSx = { width: 18, height: 18, border: '1px solid', borderColor: 'text.secondary', opacity: 0.6 }
const landedCellSx = { ...cellSx, borderColor: 'success.main', bgcolor: 'success.main', opacity: 1 }

/**
 * Panel 03: today's favourites. Their progress and what comes next: the
 * launch of the favourites player or the next game to open by hand, the wrap-up
 * once everything has landed, or picking favourites when there are none.
 *
 * @param {{ favoriteGames: object[], favorites: object, launch: { isLaunching: boolean, launch: () => void }, now: Date, xpEarnedToday: number }} props
 */
export default function LaunchSequence({ favoriteGames, favorites, launch, now, xpEarnedToday }) {
  const landedCount = favoriteGames.filter(game => game.hasSubmittedForLatest).length
  const isComplete = landedCount === favoriteGames.length

  if (favoriteGames.length === 0) return <LaunchPanel><NoFavorites /></LaunchPanel>

  return (
    <LaunchPanel>
      <Progress landedCount={landedCount} total={favoriteGames.length} />
      {isComplete
        ? <MissionComplete favoriteGames={favoriteGames} xpEarnedToday={xpEarnedToday} now={now} />
        : <LaunchQueue favoriteGames={favoriteGames} favorites={favorites} launch={launch} now={now} />}
    </LaunchPanel>
  )
}

function LaunchPanel({ children }) {
  return <SectionCard index="03" title="Launch sequence" subtitle="Favorites player" isList={false} sx={{ height: 'auto' }}>{children}</SectionCard>
}

function Progress({ landedCount, total }) {
  return (
    <Box sx={progressSx}>
      <div>
        <span>Today's favorites</span><br />
        <Box component="b" sx={{ fontSize: 22, color: 'text.primary' }}>{landedCount} / {total}</Box> landed
      </div>
      <Box role="img" aria-label={`${landedCount} of ${total} favorites landed`} sx={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
        {Array.from({ length: total }, (_, index) => <Box key={index} sx={index < landedCount ? landedCellSx : cellSx} />)}
      </Box>
    </Box>
  )
}
