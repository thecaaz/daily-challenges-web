import React from 'react'
import { Box, Typography, Chip, LinearProgress, Tooltip } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import useXpGainFlash from '../../hooks/useXpGainFlash'
import formatNumber from '../../utils/formatNumber'

/** Level and XP numbers of `user`, with defaults for a user without XP data yet. */
export function getXpProgress(user) {
  const xpIntoLevel = user.xpIntoLevel ?? 0
  const xpForLevel = xpIntoLevel + (user.xpToNextLevel ?? 100)
  return {
    level: user.level ?? 1,
    streak: user.streak ?? 0,
    xpIntoLevel,
    xpForLevel,
    percent: xpForLevel > 0 ? Math.min(100, Math.round((xpIntoLevel / xpForLevel) * 100)) : 0,
  }
}

const pillSx = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  p: '4px 10px 4px 4px',
  borderRadius: 999,
  bgcolor: 'action.hover',
  boxShadow: theme => `inset 0 0 0 1px ${theme.palette.divider}`,
  mr: { xs: 0, sm: 0.5 },
}

const barColumnSx = { display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', gap: '3px', minWidth: { sm: 90, md: 120 } }

function LevelRing({ level, percent }) {
  const theme = useTheme()
  return (
    <Tooltip title={`Level ${level}`}>
      <Box sx={{ position: 'relative', width: 36, height: 36, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
        <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
          <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" stroke={theme.palette.divider} />
          <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round" stroke={theme.palette.primary.main} pathLength="100" strokeDasharray={`${percent} 100`} />
        </svg>
        <Typography component="span" aria-label={`Level ${level}`} sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 15, lineHeight: 1 }}>
          {level}
        </Typography>
      </Box>
    </Tooltip>
  )
}

function StreakChip({ streak }) {
  return (
    <Tooltip title={`${streak}-day streak`}>
      <Chip
        icon={<LocalFireDepartmentIcon sx={{ fontSize: '0.9rem !important' }} />}
        label={streak}
        size="small"
        color="primary"
        sx={{ height: 22, fontSize: '0.75rem', fontWeight: 700, bgcolor: 'primary.light', color: 'primary.dark', '& .MuiChip-icon': { color: 'primary.dark' } }}
      />
    </Tooltip>
  )
}

/** Level ring, XP bar and streak of the logged-in user, flashing "+N XP" on gains. */
export default function XpStatus({ user }) {
  const { level, streak, xpIntoLevel, xpForLevel, percent } = getXpProgress(user)
  const gain = useXpGainFlash(user.totalXp ?? 0)
  const xpText = `${formatNumber(xpIntoLevel)}/${formatNumber(xpForLevel)}`
  const hasStreak = streak > 1

  return (
    <Box className="xp" sx={pillSx}>
      <LevelRing level={level} percent={percent} />
      <Box sx={barColumnSx}>
        <LinearProgress
          variant="determinate"
          value={percent}
          aria-label={`XP progress: ${formatNumber(xpIntoLevel)} of ${formatNumber(xpForLevel)}`}
          sx={{ height: 6 }}
        />
        <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1, fontSize: 11, whiteSpace: 'nowrap' }}>
          {xpText} XP
        </Typography>
      </Box>
      {hasStreak && <StreakChip streak={streak} />}
      {gain && <span className="xp-gain" key={gain.id}>+{formatNumber(gain.amount)} XP</span>}
    </Box>
  )
}
