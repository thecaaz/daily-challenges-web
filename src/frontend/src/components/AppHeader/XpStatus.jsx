import React from 'react'
import { Box, LinearProgress, Tooltip } from '@mui/material'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import useXpGainFlash from '../../hooks/useXpGainFlash'
import formatNumber from '../../utils/formatNumber'
import { monoFont } from '../../styles/tokens'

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

const fuelSx = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: { xs: 0.75, sm: 1.25 },
  px: { xs: 0.25, sm: 1 },
  fontFamily: monoFont,
  fontSize: 11,
  color: 'text.secondary',
}

const levelSx = { fontFamily: monoFont, fontSize: 13, color: 'text.primary', whiteSpace: 'nowrap' }
const gaugeSx = { width: { xs: 44, sm: 100 }, height: 10, flexShrink: 0 }
const xpTextSx = { display: { xs: 'none', md: 'inline' }, fontFamily: monoFont, fontSize: 11, color: 'text.secondary', whiteSpace: 'nowrap' }

function StreakChip({ streak }) {
  return (
    <Tooltip title={`${streak}-day streak`}>
      <Box component="span" aria-label={`Streak: ${streak} days`} sx={streakSx}>
        <LocalFireDepartmentIcon sx={{ fontSize: 14 }} aria-hidden="true" />
        <span>{streak}</span>
      </Box>
    </Tooltip>
  )
}

const streakSx = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '2px',
  p: '2px 8px 2px 5px',
  borderRadius: 999,
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 700,
  fontSize: 12,
  color: 'warning.main',
  bgcolor: theme => (theme.palette.mode === 'dark' ? 'rgba(255,145,60,0.16)' : 'rgba(255,140,40,0.15)'),
}

/** Level, segmented XP gauge and streak of the logged-in user, flashing "+N XP" on gains. */
export default function XpStatus({ user }) {
  const { level, streak, xpIntoLevel, xpForLevel, percent } = getXpProgress(user)
  const gain = useXpGainFlash(user.totalXp ?? 0)
  const xpText = `${formatNumber(xpIntoLevel)}/${formatNumber(xpForLevel)}`
  const hasStreak = streak > 1

  return (
    <Box className="xp" sx={fuelSx}>
      <Box component="span" sx={levelSx}>LV {level}</Box>
      <LinearProgress
        variant="determinate"
        value={percent}
        aria-label={`XP progress: ${formatNumber(xpIntoLevel)} of ${formatNumber(xpForLevel)}`}
        sx={gaugeSx}
      />
      <Box component="span" sx={xpTextSx}>{xpText} XP</Box>
      {hasStreak && <StreakChip streak={streak} />}
      {gain && <span className="xp-gain" key={gain.id}>+{formatNumber(gain.amount)} XP</span>}
    </Box>
  )
}
