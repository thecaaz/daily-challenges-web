import React, { useId } from 'react'
import { Box, Paper, Typography } from '@mui/material'
import { surfaceRadius } from '../../styles/tokens'

const sectionSx = { borderRadius: surfaceRadius.card, p: { xs: '14px 10px 12px', sm: '18px 16px 16px' } }
const headerSx = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', px: 0.5, pb: 1.5 }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 21, lineHeight: 1.2 }

/** The card around a game's submissions: its title with the shown day, the `toolbar` and the list. */
export default function SubmissionsSection({ selectedDate, currentScoringDay, toolbar, children }) {
  const titleId = useId()

  return (
    <Paper elevation={0} component="section" aria-labelledby={titleId} sx={sectionSx}>
      <Box sx={headerSx}>
        <Box>
          <Typography id={titleId} component="h2" sx={titleSx}>Submissions</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>{describeDay(selectedDate, currentScoringDay)}</Typography>
        </Box>
        {toolbar}
      </Box>
      {children}
    </Paper>
  )
}

function describeDay(selectedDate, currentScoringDay) {
  if (!selectedDate) return 'All days'
  if (selectedDate === currentScoringDay) return `Today · ${selectedDate}`
  return selectedDate
}
