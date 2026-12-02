import React from 'react'
import { Box, LinearProgress, Paper, Typography } from '@mui/material'
import WhatshotIcon from '@mui/icons-material/Whatshot'
import BoltIcon from '@mui/icons-material/Bolt'
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech'
import HistoryIcon from '@mui/icons-material/History'
import timeAgo from '../../utils/timeAgo'
import formatNumber from '../../utils/formatNumber'
import PageHeader from '../ui/PageHeader'
import OptionalUserLink from '../ui/OptionalUserLink'
import StatCard from '../dashboard/StatCard'
import FriendButton from './FriendButton'
import LevelAvatar from './LevelAvatar'
import { surfaceRadius } from '../../styles/tokens'

const heroSx = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: { xs: 2, sm: 3 },
  p: { xs: 2, sm: 3 },
  mb: 1.5,
  borderRadius: surfaceRadius.card,
  '& header': { mb: 1.5 },
}

const statStripSx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
  gap: 1.5,
}

/** The profile's header card (avatar with level ring, name, XP progress, friend button) and stat tiles. */
export default function UserProfileHeader({ profile }) {
  const progress = levelProgress(profile)
  const username = profile.username || 'user'
  const userId = profile.userId

  return (
    <Box component="section" aria-label="Profile" sx={{ mb: 2.5 }}>
      <Paper elevation={0} sx={heroSx}>
        <LevelAvatar userId={userId} username={username} level={progress.level} percent={progress.percent} />
        <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
          <PageHeader
            eyebrow="Player profile"
            title={<OptionalUserLink userId={userId}>{username}</OptionalUserLink>}
            actions={userId && <FriendButton targetUserId={userId} />}
          />
          <XpProgress progress={progress} />
        </Box>
      </Paper>
      <ProfileStats profile={profile} level={progress.level} />
    </Box>
  )
}

function XpProgress({ progress }) {
  const { xpIntoLevel, xpToNextLevel, totalForLevel, percent } = progress
  return (
    <Box sx={{ maxWidth: 520 }}>
      <LinearProgress variant="determinate" value={percent} aria-label="Level progress" />
      <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 0.5 }}>
        {formatNumber(xpIntoLevel)}/{formatNumber(totalForLevel)} XP ({formatNumber(xpToNextLevel)} to go) — {percent}%
      </Typography>
    </Box>
  )
}

function ProfileStats({ profile, level }) {
  const lastPlayed = profile.lastSubmissionAt ? timeAgo(profile.lastSubmissionAt) : 'never'

  return (
    <Box sx={statStripSx}>
      <StatCard icon={<MilitaryTechIcon fontSize="small" />} label="Level" value={level} color="primary" />
      <StatCard icon={<BoltIcon fontSize="small" />} label="Total XP" value={formatNumber(profile.totalXp ?? 0)} color="secondary" />
      <StatCard icon={<WhatshotIcon fontSize="small" />} label="Day streak" value={profile.streak ?? 0} color="warning" />
      <StatCard icon={<HistoryIcon fontSize="small" />} label="Last played" value={lastPlayed} color="info" />
    </Box>
  )
}

function levelProgress(profile) {
  const xpIntoLevel = profile.xpIntoLevel ?? 0
  const xpToNextLevel = profile.xpToNextLevel ?? 0
  const totalForLevel = xpIntoLevel + xpToNextLevel
  return {
    level: profile.level ?? 1,
    xpIntoLevel,
    xpToNextLevel,
    totalForLevel,
    percent: totalForLevel > 0 ? Math.round((xpIntoLevel / totalForLevel) * 100) : 0,
  }
}
