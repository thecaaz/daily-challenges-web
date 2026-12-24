import React from 'react'
import { Box } from '@mui/material'
import NotificationsIcon from '@mui/icons-material/Notifications'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import GroupsIcon from '@mui/icons-material/Groups'
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech'
import tokens, { surfaceRadius } from '../../styles/tokens'
import { ACHIEVEMENT_TYPE, DAY_WIN_TYPE, isFriendType, isLeagueType } from './notificationTypes'

const iconSx = { fontSize: 18 }

/**
 * A square badge: a gold trophy for a day win, the rank for a placement,
 * otherwise an icon per type. On an unread (tinted) row the badge is plain surface.
 */
export default function NotificationIcon({ n, isRead = true }) {
  const isWin = n.type === DAY_WIN_TYPE
  return (
    <Box component="span" aria-hidden="true" sx={badgeSx(isWin, isRead)}>
      <NotificationGlyph n={n} isWin={isWin} />
    </Box>
  )
}

function NotificationGlyph({ n, isWin }) {
  if (isWin) return <EmojiEventsIcon sx={iconSx} />
  if (n.rank != null) return `#${n.rank}`
  if (isFriendType(n.type)) return <PersonAddIcon sx={iconSx} />
  if (isLeagueType(n.type)) return <GroupsIcon sx={iconSx} />
  if (n.type === ACHIEVEMENT_TYPE) return <MilitaryTechIcon sx={iconSx} />
  return <NotificationsIcon sx={iconSx} />
}

function badgeSx(isWin, isRead) {
  return theme => {
    const modeTokens = tokens(theme.palette.mode)
    return {
      width: 34,
      height: 34,
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      borderRadius: surfaceRadius.item,
      fontFamily: "'Baloo 2', 'Poppins', sans-serif",
      fontWeight: 800,
      fontSize: 13,
      color: isWin ? modeTokens.goldInk : modeTokens.muted,
      bgcolor: badgeBackground(modeTokens, isWin, isRead),
    }
  }
}

function badgeBackground(modeTokens, isWin, isRead) {
  if (isWin) return modeTokens.goldSoft
  return isRead ? modeTokens.surface2 : modeTokens.surface
}
