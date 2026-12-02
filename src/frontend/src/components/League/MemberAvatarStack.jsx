import React from 'react'
import { Box, Typography } from '@mui/material'
import PlayerAvatar from '../ui/PlayerAvatar'

const MAX_SHOWN = 6
const AVATAR_SIZE = 32

const stackedSx = {
  display: 'flex',
  '& > *': { position: 'relative', borderRadius: '50%', boxShadow: theme => `0 0 0 2px ${theme.palette.background.paper}` },
  '& > * + *': { ml: -0.75 },
}

/** The first members' avatars overlapping each other, plus "+N" for the rest. */
export default function MemberAvatarStack({ members, currentUserId }) {
  const shown = members.slice(0, MAX_SHOWN)
  const hiddenCount = members.length - shown.length

  return (
    <Box aria-hidden="true" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box sx={stackedSx}>
        {shown.map((member, index) => (
          <Box key={member.userId} component="span" sx={{ zIndex: shown.length - index }}>
            <PlayerAvatar userId={member.userId} username={member.username} isViewer={member.userId === currentUserId} size={AVATAR_SIZE} />
          </Box>
        ))}
      </Box>
      {hiddenCount > 0 && <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>+{hiddenCount}</Typography>}
    </Box>
  )
}
