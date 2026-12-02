import React from 'react'
import { Box, Typography } from '@mui/material'
import GamePlate from '../../ui/GamePlate'
import PlayButton from '../../ui/PlayButton'
import formatNumber from '../../../utils/formatNumber'
import { viewerRowOf } from '../../../utils/dayTable'

const centerSx = {
  position: 'absolute',
  left: '50%',
  top: '50%',
  transform: 'translate(-50%, -50%)',
  width: '46%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 0.25,
  textAlign: 'center',
  pointerEvents: 'none',
  '& a, & button': { pointerEvents: 'auto' },
}

const bigNumberSx = {
  fontFamily: "'Baloo 2', 'Poppins', sans-serif",
  fontWeight: 800,
  fontSize: 'clamp(34px, 7vw, 54px)',
  lineHeight: 0.9,
}

/**
 * The middle of the dial: the viewer's rank once they played, otherwise how
 * many played already and a button to play now.
 */
export default function DialCenter({ game, table }) {
  const viewer = viewerRowOf(table.rows)

  return (
    <Box sx={centerSx}>
      <Box sx={{ mb: 0.5 }}><GamePlate game={game} width={76} height={26} /></Box>
      {viewer ? <ViewerRank viewer={viewer} playerCount={table.rows.length} /> : <NotPlayedYet game={game} playerCount={table.rows.length} />}
    </Box>
  )
}

function ViewerRank({ viewer, playerCount }) {
  const hasRank = viewer.rank != null
  return (
    <>
      <Typography component="b" sx={bigNumberSx}>{hasRank ? `#${viewer.rank}` : '✓'}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.3 }}>
        {hasRank ? `of ${playerCount} today` : 'played today'}
        <br />
        {formatNumber(viewer.score)}
      </Typography>
    </>
  )
}

function NotPlayedYet({ game, playerCount }) {
  return (
    <>
      <Typography component="b" sx={bigNumberSx}>{playerCount}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.3 }}>
        {playerCount === 1 ? 'player has' : 'players have'} played already
      </Typography>
      <PlayButton game={game} variant="contained" size="small" sx={{ mt: 0.75 }} aria-label={`Play ${game.name}`}>Play</PlayButton>
    </>
  )
}
