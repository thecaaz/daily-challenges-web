import React from 'react'
import { Box } from '@mui/material'
import RankMedal from '../ui/RankMedal'
import { monoFont } from '../../styles/tokens'

/** Medal (top three) and "#2 / 7" in bold mono; "landed" when the rank isn't known yet. */
export default function RankReadout({ rank }) {
  if (!rank) return <Box component="span" sx={{ fontFamily: monoFont, fontSize: 13 }}>landed</Box>
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, fontFamily: monoFont, fontWeight: 700, fontSize: 14 }}>
      <RankMedal rank={rank.rank} size={20} />
      #{rank.rank} / {rank.totalSubmissions}
    </Box>
  )
}
