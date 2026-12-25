import React from 'react'
import { Link } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import { useAuth } from '../../contexts/AuthContext'
import PlayerAvatar from '../ui/PlayerAvatar'
import OptionalUserLink from '../ui/OptionalUserLink'
import RankPosition from '../SubmissionCard/RankPosition'
import { isScoreHidden } from '../SubmissionCard'
import formatNumber from '../../utils/formatNumber'
import imageUrl from '../../utils/imageUrl'
import { formatDateTime } from '../../utils/dateFormat'
import { surfaceRadius, leaderCrownColor } from '../../styles/tokens'

const rowSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '30px 32px minmax(0, 1fr) auto', sm: '30px 32px minmax(0, 1fr) 64px minmax(72px, auto)' },
  gap: 1.25,
  alignItems: 'center',
  px: 1,
  py: 0.75,
  borderRadius: surfaceRadius.item,
  transition: 'background 0.15s',
  '&:hover': { bgcolor: 'action.hover' },
  '& + &': { borderTop: '1px solid', borderColor: 'divider' },
}
const thumbnailSx = { display: { xs: 'none', sm: 'block' }, width: 64, height: 40, objectFit: 'contain', borderRadius: 1, bgcolor: 'action.hover' }
const scoreSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 18, fontVariantNumeric: 'tabular-nums', textAlign: 'right', color: 'inherit', textDecoration: 'none' }
const scoreLinkSx = { ...scoreSx, '&:hover': { color: 'primary.main', textDecoration: 'underline' } }

/**
 * Best submissions, best first, as ranked rows: medal, player, day, a small
 * screenshot and the score, which links to the submission unless it is hidden.
 */
export default function HighscoreTable({ submissions, label }) {
  const { user } = useAuth()

  return (
    <Box component="ol" aria-label={label} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {submissions.map((submission, index) => (
        <HighscoreRow key={submission.id} submission={submission} position={index + 1} isViewer={isViewerOf(submission, user)} />
      ))}
    </Box>
  )
}

function HighscoreRow({ submission, position, isViewer }) {
  const masked = isScoreHidden(submission)
  const screenshot = masked ? null : submission.thumbnailUrl ?? submission.screenshotUrl

  return (
    <Box component="li" sx={rowSx}>
      <RankPosition rank={position} />
      <PlayerAvatar userId={submission.userId} username={submission.username} isViewer={isViewer} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
          <OptionalUserLink userId={submission.userId}>{submission.username ?? 'Anonymous'}</OptionalUserLink>
          {position === 1 && <Box component="span" role="img" aria-label="Best score" sx={{ ml: 0.5, color: leaderCrownColor }}>♛</Box>}
        </Typography>
        <Typography variant="caption" noWrap component="p" sx={{ color: 'text.secondary', lineHeight: 1.3 }}>
          {submission.scoringDay ? `Day ${submission.scoringDay}` : formatDateTime(submission.createdAt)}
        </Typography>
      </Box>
      {screenshot ? <Box component="img" src={imageUrl(screenshot)} alt="" loading="lazy" sx={thumbnailSx} /> : <Box sx={{ display: { xs: 'none', sm: 'block' } }} />}
      <Score submission={submission} masked={masked} />
    </Box>
  )
}

function Score({ submission, masked }) {
  if (masked) return <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'right' }}>hidden</Typography>
  return (
    <Box component={Link} to={`/submission/${submission.id}`} aria-label={`Open the submission of ${formatNumber(submission.score)}`} sx={scoreLinkSx}>
      {formatNumber(submission.score)}
    </Box>
  )
}

function isViewerOf(submission, user) {
  return Boolean(user && submission.userId && submission.userId === user.id)
}
