import React from 'react'
import { Avatar } from '@mui/material'
import { initialsOf } from '../../utils/dayTable'

const INITIALS_SCALE = 0.34
const VIEWER_LABEL_SCALE = 0.3
const HUE_STEP = 67
const CORNER_SCALE = 0.24

/** A stable hue per player, so the same person keeps their colour everywhere. */
export const playerHue = userId => (Math.abs(Number(userId) || 0) * HUE_STEP) % 360

const hueColors = (hue, isDark) => (isDark
  ? { bgcolor: `hsl(${hue} 45% 26%)`, color: `hsl(${hue} 85% 86%)` }
  : { bgcolor: `hsl(${hue} 70% 90%)`, color: `hsl(${hue} 55% 28%)` })

/**
 * A player's initials on a tint of their own hue (dark tint with light
 * letters at night, the reverse by day); the viewer always gets the accent,
 * so "you" is easy to spot. Square like the console's panels unless
 * `shape` is "circular".
 */
export default function PlayerAvatar({ userId, username, isViewer = false, size = 32, shape = 'rounded' }) {
  return (
    <Avatar
      aria-hidden="true"
      variant={shape}
      sx={theme => ({
        width: size,
        height: size,
        fontSize: size * (isViewer ? VIEWER_LABEL_SCALE : INITIALS_SCALE),
        letterSpacing: isViewer ? '-0.02em' : 0,
        fontWeight: 600,
        borderRadius: shape === 'rounded' ? `${Math.round(size * CORNER_SCALE)}px` : '50%',
        ...(isViewer
          ? { bgcolor: theme.palette.primary.main, color: theme.palette.primary.contrastText }
          : hueColors(playerHue(userId), theme.palette.mode === 'dark')),
      })}
    >
      {isViewer ? 'You' : initialsOf(username)}
    </Avatar>
  )
}
