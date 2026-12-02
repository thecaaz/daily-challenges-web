import React from 'react'
import { Box, Button, Typography } from '@mui/material'
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch'
import SectionCard from '../ui/SectionCard'
import GamePlate from '../ui/GamePlate'
import { formatTimeLeft, msUntilReset, scoringWindowOf } from '../../utils/scoringWindow'
import { monoFont } from '../../styles/tokens'
import { monoSmallSx } from './missionStyles'

const stageSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.25,
  py: 1,
  borderBottom: '1px dashed',
  borderColor: 'divider',
  fontSize: 13,
}

const launchButtonSx = theme => ({
  width: '100%',
  minHeight: 56,
  fontFamily: monoFont,
  fontSize: 15,
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  '&:not(.Mui-disabled)': { boxShadow: `0 0 0 3px ${theme.palette.background.paper}, 0 0 0 5px ${theme.palette.primary.main}` },
})

/**
 * Panel 03: today's favourites progress, the favourites player's queue
 * (playable ones numbered in order, the rest marked "manual") and the
 * Launch button that starts the countdown and the player.
 *
 * @param {{ favoriteGames: object[], favorites: object, launch: { isLaunching: boolean, launch: () => void }, now: Date }} props
 */
export default function LaunchSequence({ favoriteGames, favorites, launch, now }) {
  const doneCount = favoriteGames.filter(game => game.hasSubmittedForLatest).length
  const queue = favorites.playable
  const queuedIds = new Set(queue.map(game => game.id))
  const manual = favoriteGames.filter(game => !game.hasSubmittedForLatest && !queuedIds.has(game.id))
  const playCount = favorites.checkingPlayable ? '…' : queue.length

  return (
    <SectionCard index="03" title="Launch sequence" subtitle="Favorites player" isList={false} sx={{ height: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, ...monoSmallSx, fontSize: 12 }}>
        <div>
          <span>Today's favorites</span><br />
          <Box component="b" sx={{ fontSize: 22, color: 'text.primary' }}>{doneCount} / {favoriteGames.length}</Box> landed
        </div>
        <Box role="img" aria-label={`${doneCount} of ${favoriteGames.length} favourites landed`} sx={{ display: 'flex', gap: '3px' }}>
          {favoriteGames.map((game, index) => (
            <Box key={game.id} sx={{ width: 18, height: 18, border: '1px solid', borderColor: index < doneCount ? 'success.main' : 'text.secondary', bgcolor: index < doneCount ? 'success.main' : 'transparent', opacity: index < doneCount ? 1 : 0.6 }} />
          ))}
        </Box>
      </Box>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, mb: 1.5, p: 0 }}>
        {queue.map((game, index) => (
          <Stage key={game.id} game={game} marker={String(index + 1).padStart(2, '0')} note={timeLeftNote(game, now)} />
        ))}
        {manual.map(game => <Stage key={game.id} game={game} marker="--" note="manual · new tab" isMuted />)}
        {queue.length === 0 && manual.length === 0 && (
          <Box component="li" sx={{ ...stageSx, color: 'text.secondary' }}>No favourites left today</Box>
        )}
      </Box>
      <Button
        variant="contained"
        onClick={launch.launch}
        disabled={queue.length === 0 || launch.isLaunching}
        startIcon={<RocketLaunchIcon />}
        aria-label={`Launch the favorites player, Play (${playCount})`}
        sx={launchButtonSx}
      >
        Launch · Play ({playCount})
      </Button>
      <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1.25 }}>
        The ship visits each playable favourite in order. Each game opens in the app; Submit captures the score through the extension.
      </Typography>
    </SectionCard>
  )
}

function Stage({ game, marker, note, isMuted = false }) {
  return (
    <Box component="li" sx={{ ...stageSx, color: isMuted ? 'text.secondary' : 'text.primary' }}>
      <Box component="span" sx={{ ...monoSmallSx, width: 20 }}>{marker}</Box>
      <GamePlate game={game} width={56} height={20} radius={1} padding={0.25} />
      <span>{game.name}</span>
      <Box component="small" sx={{ ...monoSmallSx, ml: 'auto' }}>{note}</Box>
    </Box>
  )
}

function timeLeftNote(game, now) {
  const window = scoringWindowOf(game)
  return window ? `T-${formatTimeLeft(msUntilReset(window, now))}` : ''
}
