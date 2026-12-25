import React from 'react'
import { Box, Tooltip, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import LockIcon from '@mui/icons-material/Lock'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import { achievementIcon } from '../../utils/achievementIcons'
import parseUtcDate from '../../utils/parseUtcDate'
import { surfaceRadius } from '../../styles/tokens'

const badgeSx = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 0.75,
  p: 1,
  height: '100%',
  borderRadius: surfaceRadius.item,
  border: '1px solid',
  cursor: 'default',
  userSelect: 'none',
}

const unlockedSx = theme => ({ borderColor: 'transparent', bgcolor: alpha(theme.palette.primary.main, 0.1) })
const lockedSx = { borderColor: 'divider', borderStyle: 'dashed' }

const iconCircleSx = isUnlocked => theme => ({
  width: 40,
  height: 40,
  borderRadius: '50%',
  display: 'grid',
  placeItems: 'center',
  fontSize: 22,
  color: isUnlocked ? theme.palette.primary.main : theme.palette.text.disabled,
  bgcolor: isUnlocked ? theme.palette.background.paper : theme.palette.action.hover,
  '& svg': { fontSize: 'inherit' },
})

export default function AchievementBadge({ achievement }) {
  const { name, iconKey, unlockedAt } = achievement
  const isUnlocked = Boolean(unlockedAt)

  return (
    <Tooltip title={<AchievementDetails achievement={achievement} />} arrow>
      <Box sx={[badgeSx, isUnlocked ? unlockedSx : lockedSx]}>
        <Box sx={iconCircleSx(isUnlocked)}>
          {isUnlocked ? (achievementIcon(iconKey) || <EmojiEventsIcon />) : <LockIcon />}
        </Box>
        <Typography variant="caption" align="center" sx={{ fontSize: '0.68rem', fontWeight: 600, lineHeight: 1.2, wordBreak: 'break-word', color: isUnlocked ? 'text.primary' : 'text.secondary' }}>
          {name}
        </Typography>
      </Box>
    </Tooltip>
  )
}

function AchievementDetails({ achievement }) {
  const { name, description, unlockedAt } = achievement
  return (
    <Box sx={{ maxWidth: 200 }}>
      <Typography variant="subtitle2">{name}</Typography>
      <Typography variant="body2" sx={{ opacity: 0.8 }}>{description}</Typography>
      {unlockedAt && (
        <Typography variant="caption" sx={{ opacity: 0.6, color: 'inherit' }}>
          {parseUtcDate(unlockedAt).toLocaleDateString()}
        </Typography>
      )}
    </Box>
  )
}
