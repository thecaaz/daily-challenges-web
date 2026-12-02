import React from 'react'
import { Box, Button, Chip } from '@mui/material'
import SectionCard from '../ui/SectionCard'
import timeAgo from '../../utils/timeAgo'
import PersonRow from './PersonRow'
import { RowList } from './ListRow'

export default function SentRequestsList({ requests, actions }) {
  return (
    <SectionCard title="Sent Requests" isList={false}>
      <RowList label="Sent friend requests">
        {requests.map(friendRequest => (
          <PersonRow key={friendRequest.id} userId={friendRequest.receiverId} username={friendRequest.receiverUsername} secondary={<SentState friendRequest={friendRequest} />}>
            <Button size="small" variant="outlined" onClick={() => actions.cancel(friendRequest)} disabled={actions.isRequestBusy(friendRequest)}>
              Cancel
            </Button>
          </PersonRow>
        ))}
      </RowList>
    </SectionCard>
  )
}

function SentState({ friendRequest }) {
  return (
    <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Chip label="Pending" size="small" sx={{ height: 20, fontSize: '0.68rem' }} />
      {friendRequest.createdAt && `sent ${timeAgo(friendRequest.createdAt)}`}
    </Box>
  )
}
