import React from 'react'
import { Box, Typography } from '@mui/material'
import SectionCard from '../ui/SectionCard'
import { monoFont } from '../../styles/tokens'

const actionSx = { display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }
const daySx = { fontFamily: monoFont, fontSize: 12, color: 'text.secondary' }

/** The panel around a game's submissions: its title, the shown day, the `toolbar` and the list. */
export default function SubmissionsSection({ selectedDate, currentScoringDay, toolbar, children }) {
  const dayAndToolbar = (
    <Box sx={actionSx}>
      <Typography component="span" sx={daySx}>{describeDay(selectedDate, currentScoringDay)}</Typography>
      {toolbar}
    </Box>
  )

  return <SectionCard title="Submissions" action={dayAndToolbar} isList={false} sx={{ height: 'auto' }}>{children}</SectionCard>
}

function describeDay(selectedDate, currentScoringDay) {
  if (!selectedDate) return 'All days'
  if (selectedDate === currentScoringDay) return `Today · ${selectedDate}`
  return selectedDate
}
