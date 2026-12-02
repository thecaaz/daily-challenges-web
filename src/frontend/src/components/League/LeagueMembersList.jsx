import React from 'react'
import { Chip, IconButton, Tooltip } from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import PersonRow from '../Friends/PersonRow'
import { RowList } from '../Friends/ListRow'

const ownerChipSx = { ml: 1, height: 20, fontSize: '0.68rem', verticalAlign: 'middle' }

/**
 * League members. When `canRemoveMembers`, every member other than the
 * current user gets a remove button.
 */
export default function LeagueMembersList({ league, currentUserId, canRemoveMembers, onRemove }) {
  const members = league.members || []

  return (
    <RowList label="Members">
      {members.map(member => (
        <MemberRow
          key={member.userId}
          member={member}
          isLeagueOwner={member.role === 'owner' || member.userId === league.ownerId}
          canRemove={canRemoveMembers && member.userId !== currentUserId}
          onRemove={onRemove}
        />
      ))}
    </RowList>
  )
}

function MemberRow({ member, isLeagueOwner, canRemove, onRemove }) {
  return (
    <PersonRow
      userId={member.userId}
      username={member.username}
      badge={isLeagueOwner && <Chip label="Owner" size="small" color="primary" sx={ownerChipSx} />}
      secondary={`Level ${member.level} · Streak ${member.streak}`}
    >
      {canRemove && (
        <Tooltip title="Remove member">
          <IconButton size="small" onClick={() => onRemove(member.userId, member.username)}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </PersonRow>
  )
}

