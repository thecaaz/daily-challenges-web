import React from 'react'
import { Box } from '@mui/material'
import { podiumColors } from '../../styles/tokens'

const PODIUM_SIZE = 3

export const isOnPodium = rank => rank >= 1 && rank <= PODIUM_SIZE

/** A round 1st/2nd/3rd badge; nothing for other ranks. */
export default function RankMedal({ rank, size = 28, sx }) {
  if (!isOnPodium(rank)) return null
  return (
    <Box
      component="span"
      role="img"
      aria-label={`Rank ${rank}`}
      sx={{
        display: 'inline-grid',
        placeItems: 'center',
        flexShrink: 0,
        width: size,
        height: size,
        borderRadius: '50%',
        fontFamily: "'Baloo 2', 'Poppins', sans-serif",
        fontWeight: 800,
        fontSize: size * 0.5,
        color: podiumColors.ink,
        bgcolor: podiumColors[rank],
        ...sx,
      }}
    >
      {rank}
    </Box>
  )
}
