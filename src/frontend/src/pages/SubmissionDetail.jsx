import React from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { Typography, Box } from '@mui/material'
import AppButton from '../components/ui/AppButton'
import PageHeader from '../components/ui/PageHeader'
import PanZoomImage from '../components/ui/PanZoomImage'
import PlayerAvatar from '../components/ui/PlayerAvatar'
import OptionalUserLink from '../components/ui/OptionalUserLink'
import Loading from '../components/ui/Loading'
import NotFound from '../components/ui/NotFound'
import SubmissionResultCard from '../components/SubmissionCard/SubmissionResultCard'
import NoScreenshot from '../components/SubmissionCard/NoScreenshot'
import { isScoreHidden } from '../components/SubmissionCard'
import { dashboardLayoutSx, sideColumnSx } from '../components/dashboard/dashboardLayout'
import useSubmission from '../hooks/useSubmission'
import imageUrl from '../utils/imageUrl'
import goBackOrRoute from '../utils/navigation'
import ConsolePanel from '../components/ui/ConsolePanel'

const SCREENSHOT_HEIGHT = { xs: 360, md: 600 }

export default function SubmissionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { submission, loading, error, retry } = useSubmission(id)

  if (loading) return <Loading />
  if (error) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography gutterBottom>Failed to load this submission.</Typography>
        <AppButton onClick={retry}>Retry</AppButton>
      </Box>
    )
  }
  if (!submission) return <NotFound message="Submission not found" />

  const masked = isScoreHidden(submission)
  const missingScreenshotText = masked ? 'The screenshot is hidden until you submit your own score for today.' : 'No screenshot attached.'
  const goBack = () => goBackOrRoute(navigate, location, `/games/${submission.gameId}`, { locationSearch: location.search, scoringDay: submission.scoringDay })

  return (
    <Box>
      <PageHeader
        documentTitle={`${submission.username ?? 'Anonymous'}'s submission`}
        eyebrow={submission.scoringDay ? `Submission · Day ${submission.scoringDay}` : 'Submission'}
        title={<SubmitterTitle submission={submission} />}
        actions={<AppButton onClick={goBack} variant="outlined">Back</AppButton>}
      />
      <Box sx={dashboardLayoutSx}>
        <ConsolePanel sx={{ p: { xs: 1.5, sm: 2 } }}>
          {submission.screenshotUrl
            ? <PanZoomImage src={imageUrl(submission.screenshotUrl)} alt="screenshot" height={SCREENSHOT_HEIGHT} />
            : <NoScreenshot text={missingScreenshotText} height={SCREENSHOT_HEIGHT} />}
        </ConsolePanel>
        <Box sx={sideColumnSx}>
          <SubmissionResultCard submission={submission} masked={masked} />
        </Box>
      </Box>
    </Box>
  )
}

function SubmitterTitle({ submission }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, maxWidth: '100%' }}>
      <PlayerAvatar userId={submission.userId} username={submission.username} size={40} />
      <OptionalUserLink userId={submission.userId}>{submission.username ?? 'Anonymous'}</OptionalUserLink>
    </Box>
  )
}
