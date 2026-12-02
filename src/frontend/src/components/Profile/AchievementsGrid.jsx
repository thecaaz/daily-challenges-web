import React from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'
import useAchievements from '../../hooks/useAchievements'
import SectionCard from '../ui/SectionCard'
import AchievementBadge from './AchievementBadge'
import { plainListSx } from '../Friends/socialStyles'

const badgeGridSx = { ...plainListSx, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 1, px: 0.5, pb: 0.5 }

export default function AchievementsGrid({ userId }) {
  const { achievements, loading } = useAchievements(userId)

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
  if (!achievements || achievements.length === 0) return null

  const unlocked = achievements.filter(achievement => achievement.unlockedAt)
  const locked = achievements.filter(achievement => !achievement.unlockedAt)

  return (
    <SectionCard title="Achievements" action={<UnlockedCount unlocked={unlocked.length} total={achievements.length} />} isList={false}>
      <Box component="ul" aria-label="Achievements" sx={badgeGridSx}>
        {[...unlocked, ...locked].map(achievement => (
          <Box component="li" key={achievement.achievementId}>
            <AchievementBadge achievement={achievement} />
          </Box>
        ))}
      </Box>
    </SectionCard>
  )
}

function UnlockedCount({ unlocked, total }) {
  if (unlocked === 0) return null
  return (
    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
      <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>{unlocked}/{total}</Box> unlocked
    </Typography>
  )
}
