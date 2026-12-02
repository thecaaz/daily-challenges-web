import React from 'react'
import { Box, Paper, Typography } from '@mui/material'
import PlaylistPlayIcon from '@mui/icons-material/PlaylistPlay'
import AppButton from '../ui/AppButton'
import GamePlate from '../ui/GamePlate'
import PageHeader from '../ui/PageHeader'

const MAX_QUEUE_PREVIEW = 4

/** Today's date and title, with the favourites player: its queue and the Play (N) button. */
export default function TodayHeader({ favorites }) {
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

  return <PageHeader eyebrow={today} title="Today" actions={<PlayQueue favorites={favorites} />} />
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
