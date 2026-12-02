import React from 'react'
import { Box, TextField, Button, CircularProgress, Typography } from '@mui/material'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import SectionCard from '../ui/SectionCard'

/** `friendRequest` is the state returned by useSendFriendRequest. */
export default function AddFriendForm({ friendRequest }) {
  const { username, setUsername, isSending, canSend, send } = friendRequest
  const sendIcon = isSending ? <CircularProgress size={14} color="inherit" /> : <PersonAddIcon />

  const handleKeyDown = event => {
    if (event.key === 'Enter' && !isSending) send()
  }

  return (
    <SectionCard title="Add a friend" isList={false}>
      <Box sx={{ px: 0.5, pb: 0.5 }}>
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mb: 1.5 }}>
          Send a request by username. Friends show up on your dashboard and in today's tables.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            label="Username"
            value={username}
            onChange={event => setUsername(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            sx={{ flex: '1 1 160px' }}
          />
          <Button variant="contained" startIcon={sendIcon} onClick={send} disabled={!canSend}>
            Send Request
          </Button>
        </Box>
      </Box>
    </SectionCard>
  )
}
