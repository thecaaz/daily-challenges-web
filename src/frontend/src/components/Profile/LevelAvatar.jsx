import React from 'react'
import { Box } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import PlayerAvatar from '../ui/PlayerAvatar'
import { HEADING_FONT } from '../Friends/socialStyles'

const RING_SIZE = 104
const RING_STROKE = 6
const AVATAR_SIZE = 80

const levelBadgeSx = {
  position: 'absolute',
  left: '50%',
  bottom: -6,
  transform: 'translateX(-50%)',
  px: 1,
  borderRadius: '2px',
  fontFamily: HEADING_FONT,
  fontWeight: 800,
  fontSize: 13,
  lineHeight: '20px',
  whiteSpace: 'nowrap',
  bgcolor: 'primary.main',
  color: 'primary.contrastText',
  boxShadow: theme => `0 0 0 3px ${theme.palette.background.paper}`,
}

/** A big player avatar inside a ring filled to the XP progress of the level (`percent`), with a level badge. */
export default function LevelAvatar({ userId, username, level, percent }) {
  const theme = useTheme()
  const radius = (RING_SIZE - RING_STROKE) / 2

  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: RING_SIZE, height: RING_SIZE, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} width={RING_SIZE} height={RING_SIZE} style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={radius} fill="none" strokeWidth={RING_STROKE} stroke={theme.palette.divider} />
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={radius} fill="none" strokeWidth={RING_STROKE} strokeLinecap="round" stroke={theme.palette.primary.main} pathLength="100" strokeDasharray={`${percent} 100`} />
      </svg>
      <PlayerAvatar userId={userId} username={username} size={AVATAR_SIZE} shape="circular" />
      <Box component="span" sx={levelBadgeSx}>Lv {level}</Box>
    </Box>
  )
}
