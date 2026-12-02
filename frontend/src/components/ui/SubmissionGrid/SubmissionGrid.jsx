import React from 'react'
import { Grid } from '@mui/material'
import SubmissionCard from '../../SubmissionCard'

/** The old Grid (before MUI 7) put 16px of item padding below the container's margin; pt keeps that spacing. */
const gridSx = { mt: 1, pt: 2 }

/** Responsive grid of submission cards; `cardPropsFor(submission)` adds props to each card. */
export default function SubmissionGrid({ submissions, cardPropsFor }) {
  if (!submissions || submissions.length === 0) return null

  return (
    <Grid container spacing={2} sx={gridSx}>
      {submissions.map(submission => (
        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={submission.id}>
          <SubmissionCard submission={submission} {...cardPropsFor?.(submission)} />
        </Grid>
      ))}
    </Grid>
  )
}
