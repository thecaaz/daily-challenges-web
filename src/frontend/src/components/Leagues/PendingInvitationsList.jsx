import React from 'react'
import { Box, Button } from '@mui/material'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import SectionCard from '../ui/SectionCard'
import ListRow, { RowList } from '../Friends/ListRow'
import { iconTileSx } from '../Friends/socialStyles'

/** `response` is the state returned by useLeagueInvitationResponse. */
export default function PendingInvitationsList({ invitations, response }) {
  return (
    <SectionCard title="Pending Invitations" subtitle={`${invitations.length} waiting`} isList={false}>
      <RowList label="Pending league invitations">
        {invitations.map(invitation => (
          <ListRow
            key={invitation.id}
            leading={<Box sx={iconTileSx('primary', 36)}><EmailOutlinedIcon fontSize="small" /></Box>}
            title={invitation.leagueName}
            secondary={`Invited by ${invitation.inviterUsername}`}
          >
            <Button size="small" variant="contained" onClick={() => response.accept(invitation)} disabled={response.isResponding}>
              Accept
            </Button>
            <Button size="small" variant="outlined" onClick={() => response.decline(invitation)} disabled={response.isResponding}>
              Decline
            </Button>
          </ListRow>
        ))}
      </RowList>
    </SectionCard>
  )
}
