import React from 'react'
import { Typography } from '@mui/material'
import { describeRule } from '../../utils/missionGames'

/** "↑ Higher wins" / "↓ Lower wins" in small muted type. */
export default function RuleNote({ rankingMode }) {
  return <Typography component="span" sx={{ fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap' }}>{describeRule(rankingMode)}</Typography>
}
