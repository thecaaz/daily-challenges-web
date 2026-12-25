import React from 'react'
import { Box, Typography } from '@mui/material'
import { useAuth } from '../../contexts/AuthContext'
import PlayerAvatar from '../ui/PlayerAvatar'
import { formatDateTime } from '../../utils/dateFormat'
import SubmitterName from './SubmitterName'
import RankPosition from './RankPosition'
import WinnerCrown from './WinnerCrown'
import ScoreValue from './ScoreValue'

const rowSx = { display: 'grid', gridTemplateColumns: '30px 32px minmax(0, 1fr) auto', gap: 1.25, alignItems: 'center' }

/** Rank, avatar, submitter (with the winner's crown), submission time and score of one submission. */
export default function SubmissionSummary({ submission, masked }) {
  const { user } = useAuth()
  const isOwnSubmission = Boolean(submission.userId && user && submission.userId === user.id)

  return (
    <Box sx={rowSx}>
      <RankPosition rank={submission.rank} />
      <PlayerAvatar userId={submission.userId} username={submission.username} isViewer={isOwnSubmission} />
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
          <SubmitterName submission={submission} />
          {submission.isDayWinner && <WinnerCrown scoringDay={submission.scoringDay} />}
        </Box>
        <Typography variant="caption" noWrap component="p" sx={{ color: 'text.secondary', lineHeight: 1.3 }}>
          {formatDateTime(submission.createdAt)}
        </Typography>
      </Box>
      <ScoreValue submission={submission} masked={masked} />
    </Box>
  )
}
