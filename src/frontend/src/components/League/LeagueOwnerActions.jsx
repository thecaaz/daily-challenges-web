import React from 'react'
import { Button } from '@mui/material'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import LinkIcon from '@mui/icons-material/Link'
import EditIcon from '@mui/icons-material/EditOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'

export default function LeagueOwnerActions({ onInvite, onCreateLink, isCreatingLink, onRename, onDelete }) {
  return (
    <>
      <Button variant="contained" startIcon={<PersonAddIcon />} onClick={onInvite}>
        Invite
      </Button>
      <Button variant="outlined" startIcon={<LinkIcon />} onClick={onCreateLink} disabled={isCreatingLink}>
        Create invite link
      </Button>
      <Button variant="outlined" startIcon={<EditIcon />} onClick={onRename}>
        Rename
      </Button>
      <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={onDelete}>
        Delete
      </Button>
    </>
  )
}
