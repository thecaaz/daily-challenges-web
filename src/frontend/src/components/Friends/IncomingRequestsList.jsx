import React from 'react'
import { Button } from '@mui/material'
import SectionCard from '../ui/SectionCard'
import timeAgo from '../../utils/timeAgo'
import PersonRow from './PersonRow'
import { RowList } from './ListRow'

function requestAge(friendRequest) {
  return friendRequest.createdAt ? `wants to be friends · ${timeAgo(friendRequest.createdAt)}` : 'wants to be friends'
}

export default function IncomingRequestsList({ requests, actions }) {
  return (
    <SectionCard title="Incoming Requests" subtitle={`${requests.length} waiting`} isList={false}>
      <RowList label="Incoming friend requests">
        {requests.map(friendRequest => (
          <PersonRow key={friendRequest.id} userId={friendRequest.senderId} username={friendRequest.senderUsername} secondary={requestAge(friendRequest)}>
            <Button size="small" variant="contained" onClick={() => actions.accept(friendRequest)} disabled={actions.isRequestBusy(friendRequest)}>
              Accept
            </Button>
            <Button size="small" variant="outlined" onClick={() => actions.decline(friendRequest)} disabled={actions.isRequestBusy(friendRequest)}>
              Decline
            </Button>
          </PersonRow>
        ))}
      </RowList>
    </SectionCard>
  )
}
