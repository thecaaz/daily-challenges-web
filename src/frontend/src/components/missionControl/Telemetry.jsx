import React from 'react'
import { Box, Typography } from '@mui/material'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import BoltIcon from '@mui/icons-material/Bolt'
import { monoFont } from '../../styles/tokens'
import { monoLabelSx } from './missionStyles'

const stripSx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(5, minmax(0, 1fr))' },
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
  mb: 2,
}

const cellSx = {
  px: 1.75,
  py: 1.25,
  borderRight: '1px solid',
  borderBottom: { xs: '1px solid', md: 0 },
  borderColor: 'divider',
  '&:last-of-type': { borderRight: 0, gridColumn: { xs: '1 / -1', md: 'auto' }, borderBottom: 0 },
  '&:nth-of-type(2n)': { borderRight: { xs: 0, md: '1px solid' }, borderRightColor: 'divider' },
}

const valueSx = { fontFamily: monoFont, fontSize: 26, fontWeight: 700, lineHeight: 1.2, display: 'flex', alignItems: 'center', gap: 0.75 }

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
          <Typography component="small" sx={{ ...monoLabelSx, fontSize: 10, display: 'block' }}>{cell.label}</Typography>
          <Typography component="b" sx={valueSx}>
            {cell.icon}
            <span>{cell.value}</span>
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
