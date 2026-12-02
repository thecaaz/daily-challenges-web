import React from 'react'
import { Box, Paper, Typography } from '@mui/material'
import LockIcon from '@mui/icons-material/Lock'
import PanZoomImage from '../ui/PanZoomImage'
import PlayerAvatar from '../ui/PlayerAvatar'
import OptionalUserLink from '../ui/OptionalUserLink'
import RankPosition from '../SubmissionCard/RankPosition'
import WinnerCrown from '../SubmissionCard/WinnerCrown'
import NoScreenshot from '../SubmissionCard/NoScreenshot'
import { isScoreHidden } from '../SubmissionCard'
import formatNumber from '../../utils/formatNumber'
import imageUrl from '../../utils/imageUrl'
import { formatDateTime } from '../../utils/dateFormat'
import { surfaceRadius } from '../../styles/tokens'

const SCREENSHOT_HEIGHT = { xs: 360, md: 500 }
const headerSx = { display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr) auto', gap: 1.25, alignItems: 'center', mb: 1.5 }
const nameSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 20, lineHeight: 1.2 }
const scoreSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 26, sm: 32 }, lineHeight: 1, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }

/** One side of a comparison: the submitter with rank and crown, the score, its time and the zoomable screenshot. */
export default function ComparePanel({ submission }) {
  const masked = isScoreHidden(submission)
  const missingScreenshotText = masked ? 'Screenshot hidden until you submit today' : 'No screenshot attached'

  return (
    <Paper elevation={0} component="section" aria-label={`${submission.username ?? 'Anonymous'}'s submission`} sx={{ borderRadius: surfaceRadius.card, p: { xs: 1.5, sm: 2 }, minWidth: 0 }}>
      <Box sx={headerSx}>
        <PlayerAvatar userId={submission.userId} username={submission.username} size={40} />
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
            <SubmitterName submission={submission} />
            {submission.isDayWinner && <WinnerCrown scoringDay={submission.scoringDay} fontSize="1.2rem" />}
            {submission.rank != null && <RankPosition rank={submission.rank} size={24} />}
          </Box>
          <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>
            {formatDateTime(submission.createdAt)}
            {submission.scoringDay && ` · Day: ${submission.scoringDay}`}
          </Typography>
        </Box>
        <Score submission={submission} masked={masked} />
      </Box>
      {submission.screenshotUrl
        ? <PanZoomImage src={imageUrl(submission.screenshotUrl)} alt={`${submission.username ?? 'Anonymous'} screenshot`} height={SCREENSHOT_HEIGHT} />
        : <NoScreenshot text={missingScreenshotText} height={SCREENSHOT_HEIGHT} />}
    </Paper>
  )
}

function SubmitterName({ submission }) {
  return (
    <OptionalUserLink userId={submission.userId}>
      <Typography component="span" noWrap sx={nameSx}>{submission.username}</Typography>
    </OptionalUserLink>
  )
}

function Score({ submission, masked }) {
  if (masked) {
    return (
      <Typography component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary', fontWeight: 600 }}>
        <LockIcon sx={{ fontSize: 18 }} /> Hidden
      </Typography>
    )
  }
  return <Typography component="span" sx={scoreSx}>{formatNumber(submission.score)}</Typography>
}
