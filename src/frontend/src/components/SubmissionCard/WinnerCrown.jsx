import React from 'react'
import { Box, Tooltip } from '@mui/material'
import { leaderCrownColor } from '../../styles/tokens'

/** The gold crown of a scoring day's winner, named after the day when it is known. */
export default function WinnerCrown({ scoringDay, fontSize = '1rem' }) {
  const title = scoringDay ? `Winner for ${scoringDay}` : 'Winner'
  return (
    <Tooltip title={title}>
      <Box component="span" role="img" aria-label={title} sx={{ color: leaderCrownColor, fontSize, lineHeight: 1, flexShrink: 0 }}>♛</Box>
    </Tooltip>
  )
}
