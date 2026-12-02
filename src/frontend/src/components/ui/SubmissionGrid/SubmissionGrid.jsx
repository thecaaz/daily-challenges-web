import React from 'react'
import { Box } from '@mui/material'
import SubmissionCard from '../../SubmissionCard'

const gridSx = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))', gap: 1.5 }

/** Responsive grid of submission cards; `cardPropsFor(submission)` adds props to each card. */
export default function SubmissionGrid({ submissions, cardPropsFor }) {
  if (!submissions || submissions.length === 0) return null

  return (
    <Box sx={gridSx}>
      {submissions.map(submission => (
        <SubmissionCard key={submission.id} submission={submission} {...cardPropsFor?.(submission)} />
      ))}
    </Box>
  )
}
