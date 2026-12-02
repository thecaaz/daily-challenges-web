import React from 'react'
import { Box, Divider, Paper, Typography } from '@mui/material'
import LockIcon from '@mui/icons-material/Lock'
import RankPosition from './RankPosition'
import WinnerCrown from './WinnerCrown'
import formatNumber from '../../utils/formatNumber'
import { formatDateTime } from '../../utils/dateFormat'
import { surfaceRadius } from '../../styles/tokens'

const scoreSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 44, lineHeight: 1, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }
const factSx = { display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.75 }

/** A submission's score, rank, day-winner crown, scoring day and submission time, for a page's side column. */
export default function SubmissionResultCard({ submission, masked }) {
  return (
    <Paper elevation={0} component="section" aria-label="Result" sx={{ borderRadius: surfaceRadius.card, p: { xs: 2, sm: 2.5 } }}>
      <Typography variant="overline" component="p" sx={{ color: 'text.secondary' }}>Score</Typography>
      {masked ? <HiddenScore /> : <Typography sx={scoreSx}>{formatNumber(submission.score)}</Typography>}
      {submission.rank != null && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5 }}>
          <RankPosition rank={submission.rank} />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Rank {submission.rank} of the day</Typography>
          {submission.isDayWinner && <WinnerCrown scoringDay={submission.scoringDay} fontSize="1.2rem" />}
        </Box>
      )}
      <Divider sx={{ my: 1.5 }} />
      {submission.scoringDay && <Fact label="Scoring day" value={submission.scoringDay} />}
      <Fact label="Submitted" value={formatDateTime(submission.createdAt)} />
    </Paper>
  )
}

function HiddenScore() {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
      <LockIcon />
      <Typography variant="body2">hidden until you submit today</Typography>
    </Box>
  )
}

function Fact({ label, value }) {
  return (
    <Box sx={factSx}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{value}</Typography>
    </Box>
  )
}
