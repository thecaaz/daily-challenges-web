import React from 'react'
import { Box, Paper, Typography } from '@mui/material'
import PlaylistPlayIcon from '@mui/icons-material/PlaylistPlay'
import AppButton from '../ui/AppButton'
import GamePlate from '../ui/GamePlate'

const MAX_QUEUE_PREVIEW = 4
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 32, sm: 40 }, letterSpacing: '-0.02em', lineHeight: 1 }

/** Today's date and title, with the favourites player: its queue and the Play (N) button. */
export default function TodayHeader({ favorites }) {
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2 }}>
      <Box>
        <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: '0.12em', lineHeight: 1.6 }}>{today}</Typography>
        <Typography component="h1" sx={titleSx}>Today</Typography>
      </Box>
      <PlayQueue favorites={favorites} />
    </Box>
  )
}

function PlayQueue({ favorites }) {
  const { playable, playableCount, checkingPlayable } = favorites
  const playLabel = checkingPlayable ? '…' : playableCount
  const preview = playable.slice(0, MAX_QUEUE_PREVIEW)

  return (
    <Paper
      elevation={0}
      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', p: '6px 6px 6px 14px', borderRadius: 999, border: '1px solid', borderColor: 'divider', width: { xs: '100%', sm: 'auto' }, justifyContent: 'space-between' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {preview.length > 0 ? 'Queue' : 'No playable favourites left'}
        </Typography>
        {preview.map(game => <GamePlate key={game.id} game={game} width={64} height={24} radius={999} alt={game.name} />)}
      </Box>
      <AppButton to="/dashboard/play" variant="contained" disabled={playableCount === 0} startIcon={<PlaylistPlayIcon />}>
        Play ({playLabel})
      </AppButton>
    </Paper>
  )
}
