import React from 'react'
import { Box, IconButton, Tooltip, Typography } from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import LinkIcon from '@mui/icons-material/Link'
import PlayerAvatar from '../ui/PlayerAvatar'
import ListRow, { RowList } from '../Friends/ListRow'
import { iconTileSx } from '../Friends/socialStyles'

const LEADING_SIZE = 36

export default function LeagueInvitationsList({ invitations, onCancel }) {
  const pendingInvitations = invitations || []

  if (pendingInvitations.length === 0) {
    return <Typography sx={{ color: 'text.secondary', px: 0.75 }}>No pending invitations.</Typography>
  }

  return (
    <RowList label="Pending invitations">
      {pendingInvitations.map(invitation => (
        <ListRow
          key={invitation.id}
          leading={<InviteeAvatar invitation={invitation} />}
          title={invitation.inviteeUsername ?? 'Link invite'}
          secondary={`Sent by ${invitation.inviterUsername}`}
        >
          <Tooltip title="Cancel invitation">
            <IconButton size="small" onClick={() => onCancel(invitation.id)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </ListRow>
      ))}
    </RowList>
  )
}

function InviteeAvatar({ invitation }) {
  if (!invitation.inviteeUsername) return <Box sx={iconTileSx('info', LEADING_SIZE)}><LinkIcon fontSize="small" /></Box>
  return <PlayerAvatar userId={invitation.inviteeId} username={invitation.inviteeUsername} size={LEADING_SIZE} />
}
