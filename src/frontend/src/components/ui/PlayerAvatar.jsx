import React from 'react'
import { Avatar } from '@mui/material'
import { initialsOf } from '../../utils/dayTable'
import { playerAvatarColor } from '../../styles/tokens'

/**
 * A player's initials on a colour picked by their id; the viewer always gets
 * the primary colour, so "you" is easy to spot in lists and on the dial.
 */
export default function PlayerAvatar({ userId, username, isViewer = false, size = 32 }) {
  return (
    <Avatar
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        fontWeight: 700,
        color: '#fff',
        bgcolor: isViewer ? 'primary.dark' : playerAvatarColor(userId),
      }}
    >
      {isViewer ? 'You' : initialsOf(username)}
    </Avatar>
  )
}
