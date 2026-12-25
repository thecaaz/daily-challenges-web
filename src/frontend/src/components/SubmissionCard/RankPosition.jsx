import React from 'react'
import { Typography } from '@mui/material'
import RankMedal, { isOnPodium } from '../ui/RankMedal'

const positionSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, color: 'text.secondary', textAlign: 'center', lineHeight: 1, minWidth: 28 }

/** A rank as a medal for 1st to 3rd, as "#4" below that, or a dash when unknown. */
export default function RankPosition({ rank, size = 28 }) {
  if (isOnPodium(rank)) return <RankMedal rank={rank} size={size} />
  return (
    <Typography component="span" sx={{ ...positionSx, fontSize: size * 0.55 }}>
      {rank == null ? '–' : `#${rank}`}
    </Typography>
  )
}
