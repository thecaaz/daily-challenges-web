import React from 'react'
import { Box, Typography, Tooltip, CircularProgress } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import LockIcon from '@mui/icons-material/Lock'
import AppButton from './AppButton'
import useTodaySubmitters from '../../hooks/useTodaySubmitters'
import formatNumber from '../../utils/formatNumber'
import getTokens, { surfaceRadius } from '../../styles/tokens'

const MAX_NAMED_SUBMITTERS = 3

const cardSx = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 1,
  textAlign: 'center',
  px: 2,
  py: { xs: 3, sm: 4 },
  borderRadius: surfaceRadius.tile,
  border: '1.5px dashed',
  borderColor: theme => getTokens(theme.palette.mode).lineStrong,
}
const lockSx = { display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: '50%', bgcolor: 'primary.light', color: 'primary.dark' }
const captionSx = { color: 'text.secondary', fontWeight: 600 }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 20, lineHeight: 1.2 }

function formatUsernames(names) {
  if (names.length === 1) return `${names[0]} has already submitted`
  if (names.length === 2) return `${names[0]} and ${names[1]} have already submitted`
  const allButLast = names.slice(0, -1).join(', ')
  return `${allButLast} and ${names[names.length - 1]} have already submitted`
}

/** Explains that today's scores stay hidden until the viewer submits, with who already has. */
export default function HiddenScoresCard({ gameId, search = '' }) {
  const submitters = useTodaySubmitters(gameId)

  return (
    <Box component="section" aria-label="Hidden scores" sx={cardSx}>
      <Box sx={lockSx} aria-hidden="true"><LockIcon /></Box>
      <Typography component="h3" sx={titleSx}>Today's scores are hidden.</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>Submit your score to view the leaderboard for today.</Typography>
      <Submitters submitters={submitters} />
      <AppButton
        to={`/submit/${gameId}${search}`}
        variant="contained"
        color="primary"
        startIcon={<EmojiEventsIcon />}
        aria-label="Submit score"
        sx={{ mt: 1 }}
      >
        Submit Score
      </AppButton>
    </Box>
  )
}

function Submitters({ submitters }) {
  if (submitters === null) return <CircularProgress size={16} />

  if (submitters.count === 0) return <Typography variant="body2" sx={captionSx}>🎯 Be the first to submit your score!</Typography>
  if (submitters.count <= MAX_NAMED_SUBMITTERS) return <Typography variant="body2" sx={captionSx}>{formatUsernames(submitters.usernames)}</Typography>

  return (
    <Typography variant="body2" sx={captionSx}>
      <Tooltip title={submitters.usernames.join(', ')} arrow>
        <Box component="span" sx={{ cursor: 'default', textDecoration: 'underline dotted' }}>
          {formatNumber(submitters.count)} players have already submitted
        </Box>
      </Tooltip>
    </Typography>
  )
}
