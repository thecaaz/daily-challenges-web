import React from 'react'
import { Box, Skeleton } from '@mui/material'
import useRequireAuth from '../hooks/useRequireAuth'
import useConfirm from '../hooks/useConfirm'
import useFriends from '../hooks/useFriends'
import useFriendActions from '../hooks/useFriendActions'
import useSendFriendRequest from '../hooks/useSendFriendRequest'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import PageHeader from '../components/ui/PageHeader'
import AddFriendForm from '../components/Friends/AddFriendForm'
import IncomingRequestsList from '../components/Friends/IncomingRequestsList'
import SentRequestsList from '../components/Friends/SentRequestsList'
import FriendsList from '../components/Friends/FriendsList'
import { columnSx, twoColumnLayoutSx } from '../components/Friends/socialStyles'
import { surfaceRadius } from '../styles/tokens'

const requestsColumnSx = { ...columnSx, gridRow: { lg: 1 }, gridColumn: { lg: 2 } }

export default function Friends() {
  useRequireAuth()
  const { confirm, dialogProps } = useConfirm()
  const { incoming, sent, friends, loading, refresh } = useFriends()
  const friendRequest = useSendFriendRequest(refresh)
  const actions = useFriendActions({ onChanged: refresh, confirm })

  const hasIncoming = !loading && incoming.length > 0
  const hasSent = !loading && sent.length > 0

  return (
    <Box>
      <PageHeader eyebrow="Social" title="Friends" subtitle="Compare scores with the people you play with." />
      <Box sx={twoColumnLayoutSx}>
        <Box component="aside" aria-label="Friend requests" sx={requestsColumnSx}>
          <AddFriendForm friendRequest={friendRequest} />
          {hasIncoming && <IncomingRequestsList requests={incoming} actions={actions} />}
          {hasSent && <SentRequestsList requests={sent} actions={actions} />}
        </Box>
        <Box sx={columnSx}>
          {loading
            ? <Skeleton variant="rounded" height={280} sx={{ borderRadius: surfaceRadius.card }} />
            : <FriendsList friends={friends} actions={actions} />}
        </Box>
      </Box>
      <ConfirmDialog {...dialogProps} />
    </Box>
  )
}
