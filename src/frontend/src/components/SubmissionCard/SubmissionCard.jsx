import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Box, Checkbox, Paper, Typography } from '@mui/material'
import LockIcon from '@mui/icons-material/Lock'
import imageUrl from '../../utils/imageUrl'
import getTokens, { surfaceRadius } from '../../styles/tokens'
import { isScoreHidden } from './isScoreHidden'
import stopCardNavigation from './stopCardNavigation'
import SubmissionSummary from './SubmissionSummary'

const SCREENSHOT_HEIGHT = { xs: 120, sm: 150 }

const cardSx = {
  position: 'relative',
  height: '100%',
  overflow: 'hidden',
  borderRadius: surfaceRadius.tile,
  transition: 'border-color 150ms ease',
}
const hoverableSx = { '&:hover': { borderColor: theme => getTokens(theme.palette.mode).lineStrong } }
const selectedSx = { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 }
const compareCursorSx = { cursor: 'pointer' }
const compareCheckboxSx = { position: 'absolute', top: 6, right: 6, zIndex: 1, bgcolor: 'background.paper', borderRadius: surfaceRadius.item, '&:hover': { bgcolor: 'background.paper' } }
const screenshotSx = { display: 'block', width: '100%', height: SCREENSHOT_HEIGHT, objectFit: 'contain', bgcolor: 'action.hover' }
const noScreenshotSx = { height: SCREENSHOT_HEIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, bgcolor: 'action.hover', color: 'text.secondary' }
const linkResetStyle = { textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }
const unlinkedStyle = { display: 'block', height: '100%' }

export default function SubmissionCard({ submission, compareMode, selected, onToggleCompare }) {
  const location = useLocation()
  if (!submission) return null

  const masked = isScoreHidden(submission)
  const canSelectForCompare = compareMode && !masked
  const isLinkedToDetail = !compareMode && !masked

  const handleCompareClick = event => {
    stopCardNavigation(event)
    if (onToggleCompare) onToggleCompare(submission)
  }

  const card = (
    <Paper elevation={0} sx={cardSxFor({ compareMode, selected, isLinkedToDetail })} onClick={compareMode ? handleCompareClick : undefined}>
      {canSelectForCompare && (
        <Checkbox checked={!!selected} size="small" sx={compareCheckboxSx} onClick={handleCompareClick} />
      )}
      <Screenshot submission={submission} masked={masked} />
      <Box sx={{ p: '10px 12px' }}>
        <SubmissionSummary submission={submission} masked={masked} />
      </Box>
    </Paper>
  )

  if (!isLinkedToDetail) return <div style={unlinkedStyle}>{card}</div>

  return (
    <Link to={`/submission/${submission.id}${location.search || ''}`} style={linkResetStyle}>
      {card}
    </Link>
  )
}

function Screenshot({ submission, masked }) {
  if (!masked && submission.screenshotUrl) {
    return <Box component="img" src={imageUrl(submission.thumbnailUrl ?? submission.screenshotUrl)} alt="screenshot" loading="lazy" sx={screenshotSx} />
  }
  return (
    <Box sx={noScreenshotSx}>
      {masked && <LockIcon sx={{ fontSize: 16 }} />}
      <Typography variant="caption">{masked ? 'Screenshot hidden' : 'No screenshot'}</Typography>
    </Box>
  )
}

function cardSxFor({ compareMode, selected, isLinkedToDetail }) {
  return [
    cardSx,
    isLinkedToDetail && hoverableSx,
    compareMode && compareCursorSx,
    compareMode && selected && selectedSx,
  ]
}
