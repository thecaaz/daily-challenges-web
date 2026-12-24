import React from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import AppButton from '../ui/AppButton'
import GamePlate from '../ui/GamePlate'
import { formatTimeLeft, msUntilReset, scoringWindowOf, soonestResetFirst } from '../../utils/scoringWindow'
import { isSafeHttpUrl } from '../../utils/safeUrl'
import { monoFont } from '../../styles/tokens'
import { monoSmallSx } from './missionStyles'

const stageListSx = { listStyle: 'none', m: 0, mb: 1.5, p: 0 }
/** On phones the countdown board follows right below and lists the same games. */
const manualListSx = { ...stageListSx, display: { xs: 'none', md: 'block' } }
const stageSx = { display: 'flex', alignItems: 'center', gap: 1.25, py: 1, borderBottom: '1px dashed', borderColor: 'divider', fontSize: 13 }
const hintSx = { fontSize: 12, color: 'text.secondary', mt: 1.25 }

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
 * The favourites still to play: those the extension can play in the app
 * numbered in flight order, the rest marked "manual". Below them the Launch
 * button, or without any in-app game the next one to open by hand.
 */
export default function LaunchQueue({ favoriteGames, favorites, launch, now }) {
  const queue = favorites.playable
  const queuedIds = new Set(queue.map(game => game.id))
  const manualGames = soonestResetFirst(favoriteGames.filter(game => !game.hasSubmittedForLatest && !queuedIds.has(game.id)))
  const isManualOnly = !favorites.checkingPlayable && queue.length === 0

  return (
    <>
      <Box component="ol" sx={isManualOnly ? manualListSx : stageListSx}>
        {queue.map((game, index) => (
          <Stage key={game.id} game={game} marker={String(index + 1).padStart(2, '0')} note={timeLeftNote(game, now)} />
        ))}
        {manualGames.map(game => <Stage key={game.id} game={game} marker="--" note="manual · new tab" isMuted />)}
      </Box>
      {isManualOnly
        ? <ManualLaunch game={manualGames[0]} />
        : <PlayerLaunch playCount={favorites.checkingPlayable ? null : queue.length} launch={launch} />}
    </>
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

/** `playCount` is null while the extension is still being asked. */
function PlayerLaunch({ playCount, launch }) {
  const label = `Play (${playCount ?? '…'})`
  return (
    <>
      <Button variant="contained" onClick={launch.launch} disabled={!playCount} startIcon={<RocketLaunchIcon />} aria-label={`Launch the favorites player, ${label}`} sx={launchButtonSx}>
        {launch.isLaunching ? 'Skip countdown' : `Launch · ${label}`}
      </Button>
      <Typography sx={hintSx}>
        The ship visits each playable favorite in order. Each game opens in the app; Submit captures the score through the extension.
      </Typography>
    </>
  )
}

function ManualLaunch({ game }) {
  return (
    <>
      {isSafeHttpUrl(game.url) && (
        <AppButton href={game.url} target="_blank" startIcon={<RocketLaunchIcon />} endIcon={<OpenInNewIcon />} aria-label={`Open ${game.name} in a new tab`} sx={launchButtonSx}>
          Open {game.name}
        </AppButton>
      )}
      <AppButton to={`/submit/${game.id}`} variant="outlined" fullWidth sx={{ mt: 1.5 }}>Submit {game.name} score</AppButton>
      <Typography sx={hintSx}>
        Play it on its own site, then submit your score here. In Firefox, the <Box component={Link} to="/extension" sx={{ color: 'primary.main' }}>extension</Box> plays supported games inside the app and captures the score for you.
      </Typography>
    </>
  )
}

function timeLeftNote(game, now) {
  const window = scoringWindowOf(game)
  return window ? `T-${formatTimeLeft(msUntilReset(window, now))}` : ''
}
