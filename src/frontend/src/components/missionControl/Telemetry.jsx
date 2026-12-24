import React from 'react'
import { Box, Typography } from '@mui/material'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import BoltIcon from '@mui/icons-material/Bolt'
import { monoFont } from '../../styles/tokens'
import { monoLabelSx } from './missionStyles'

/** The 1px gaps let the strip's own colour through as hairlines. On phones the five cells sit three over two. */
const stripSx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(6, minmax(0, 1fr))', md: 'repeat(5, minmax(0, 1fr))' },
  gap: '1px',
  p: '1px',
  bgcolor: 'divider',
  mb: 2,
}

const cellSx = {
  gridColumn: { xs: 'span 2', md: 'auto' },
  px: { xs: 1, sm: 1.75 },
  py: { xs: 0.75, sm: 1.25 },
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  bgcolor: 'background.paper',
  '&:nth-of-type(n + 4)': { gridColumn: { xs: 'span 3', md: 'auto' } },
}

const labelSx = { ...monoLabelSx, letterSpacing: { xs: '0.04em', sm: '0.12em' }, display: 'block' }
const valueSx = { fontFamily: monoFont, fontSize: { xs: 20, sm: 26 }, fontWeight: 700, lineHeight: 1.2, display: 'flex', alignItems: 'center', gap: 0.75 }

const pluralize = (count, noun) => `${count} ${noun}${count !== 1 ? 's' : ''}`

/** Today in numbers: active games, submissions, friends, friend activity and XP earned. */
export default function Telemetry({ summary }) {
  const { activeGameCount, submissionCountToday, friends, friendActivity, xpEarnedToday } = summary
  const cells = [
    { label: 'Active today', value: activeGameCount },
    { label: 'Submissions today', value: submissionCountToday },
    { label: 'Friends', value: friends.length },
    { label: 'Friend activity', value: pluralize(friendActivity.length, 'game'), icon: <LocalFireDepartmentIcon sx={{ fontSize: 18, color: 'warning.main' }} /> },
    { label: 'XP earned today', value: `+${xpEarnedToday}`, icon: <BoltIcon sx={{ fontSize: 18, color: 'secondary.dark' }} /> },
  ]

  return (
    <Box component="section" aria-label="Today's stats" sx={stripSx}>
      {cells.map(cell => (
        <Box key={cell.label} sx={cellSx}>
          <Typography component="small" sx={labelSx}>{cell.label}</Typography>
          <Typography component="b" sx={valueSx}>
            {cell.icon}
            <span>{cell.value}</span>
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
