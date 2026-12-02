import React from 'react'
import { Typography } from '@mui/material'
import LockIcon from '@mui/icons-material/Lock'
import formatNumber from '../../utils/formatNumber'

const hiddenScoreSx = { color: 'text.secondary', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }
const scoreSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 20, lineHeight: 1, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }

/** The formatted score, or a "Hidden" placeholder while it is masked. */
export default function ScoreValue({ submission, masked }) {
  if (masked) {
    return (
      <Typography variant="body2" component="span" sx={hiddenScoreSx}>
        <LockIcon sx={{ fontSize: 16 }} /> Hidden
      </Typography>
    )
  }
  return <Typography component="span" sx={scoreSx}>{formatNumber(submission.score)}</Typography>
}
