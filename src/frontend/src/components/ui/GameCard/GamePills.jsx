import React from 'react'
import { Chip, Tooltip } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import ScheduleIcon from '@mui/icons-material/Schedule'
import ExtensionIcon from '@mui/icons-material/Extension'
import useNow from '../../../hooks/useNow'
import { describeRankingMode } from '../../../utils/dayTable'
import { formatClock, formatTimeLeft, msUntilReset, scoringWindowOf } from '../../../utils/scoringWindow'

const MINUTE_MS = 60 * 1000
const URGENT_MS = 3 * 60 * 60 * 1000

/** "Highest wins" / "Lowest wins" pill of a game. */
export function RulePill({ game }) {
  return <Chip size="small" icon={<EmojiEventsIcon />} label={describeRankingMode(game.rankingMode)} />
}

/**
 * Reset time and time left of the game's scoring day, highlighted when it is
 * close and the viewer hasn't played; nothing without a known scoring day.
 */
export function ResetPill({ game }) {
  const now = useNow(MINUTE_MS)
  const window = scoringWindowOf(game)
  if (!window) return null

  const left = msUntilReset(window, now)
  const isUrgent = !game.hasSubmittedForLatest && left < URGENT_MS
  return (
    <Chip
      size="small"
      icon={<ScheduleIcon />}
      color={isUrgent ? 'primary' : 'default'}
      label={`Resets ${formatClock(window.end)} · ${formatTimeLeft(left)} left`}
      sx={{ fontVariantNumeric: 'tabular-nums' }}
    />
  )
}

/** Marks a game the ScoreBridge extension can play and capture in the app. */
export function ExtensionPill({ adapter }) {
  return (
    <Tooltip title={adapter.name ? `Adapter: ${adapter.name}` : 'Extension Supported'} arrow>
      <Chip size="small" icon={<ExtensionIcon aria-label="extension-supported" />} label="In app" />
    </Tooltip>
  )
}
