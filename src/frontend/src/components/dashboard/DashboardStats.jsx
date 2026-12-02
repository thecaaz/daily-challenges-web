import React from 'react'
import { Box } from '@mui/material'
import PeopleIcon from '@mui/icons-material/People'
import TodayIcon from '@mui/icons-material/Today'
import SendIcon from '@mui/icons-material/Send'
import WhatshotIcon from '@mui/icons-material/Whatshot'
import BoltIcon from '@mui/icons-material/Bolt'
import StatCard from './StatCard'

export const statStripSx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' },
  gap: 1.5,
  mb: 2.5,
}

const pluralize = (count, noun) => `${count} ${noun}${count !== 1 ? 's' : ''}`

/** Today's numbers: active games, submissions, friends, friend activity and XP earned. */
export default function DashboardStats({ summary }) {
  const { activeGameCount, submissionCountToday, friends, friendActivity, xpEarnedToday } = summary
  const hasFriendActivity = friendActivity.length > 0
  const hasEarnedXpToday = xpEarnedToday > 0

  return (
    <Box component="section" aria-label="Today's stats" sx={statStripSx}>
      <StatCard icon={<TodayIcon fontSize="small" />} label="Active today" value={activeGameCount} color="primary" />
      <StatCard icon={<SendIcon fontSize="small" />} label="Submissions today" value={submissionCountToday} color="success" />
      <StatCard icon={<PeopleIcon fontSize="small" />} label="Friends" value={friends.length} color="info" />
      {hasFriendActivity && (
        <StatCard icon={<WhatshotIcon fontSize="small" />} label="Friend activity" value={pluralize(friendActivity.length, 'game')} color="warning" />
      )}
      {hasEarnedXpToday && (
        <StatCard icon={<BoltIcon fontSize="small" />} label="XP earned today" value={`+${xpEarnedToday}`} color="secondary" />
      )}
    </Box>
  )
}
