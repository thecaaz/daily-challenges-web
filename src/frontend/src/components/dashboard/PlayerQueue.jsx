import React from 'react'
import { Box, Typography } from '@mui/material'
import GamePlate from '../ui/GamePlate'

const listSx = { listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: 1 }
const itemSx = { display: 'flex', alignItems: 'center', gap: 1, p: '4px 14px 4px 4px', borderRadius: 999, border: '1.5px solid', borderColor: 'divider', minWidth: 0 }

/** The favorites player's queue as plate pills: the current game outlined in the accent, finished ones dimmed. */
export default function PlayerQueue({ queue, currentIndex }) {
  return (
    <Box component="ol" aria-label="Queue" sx={listSx}>
      {queue.map((game, index) => (
        <QueueItem key={game.id} game={game} position={queuePosition(index, currentIndex)} />
      ))}
    </Box>
  )
}

const POSITION_CAPTIONS = { done: 'Done or skipped', current: 'Now playing', next: 'Up next' }

function QueueItem({ game, position }) {
  const isCurrent = position === 'current'
  return (
    <Box
      component="li"
      aria-current={isCurrent ? 'step' : undefined}
      sx={{ ...itemSx, borderColor: isCurrent ? 'primary.main' : 'divider', opacity: position === 'done' ? 0.6 : 1 }}
    >
      <GamePlate game={game} width={64} height={26} radius={999} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.2 }}>{game.name}</Typography>
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary', lineHeight: 1.2 }}>{POSITION_CAPTIONS[position]}</Typography>
      </Box>
    </Box>
  )
}

function queuePosition(index, currentIndex) {
  if (index < currentIndex) return 'done'
  if (index === currentIndex) return 'current'
  return 'next'
}
