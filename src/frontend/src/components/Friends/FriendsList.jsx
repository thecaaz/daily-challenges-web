import React from 'react'
import { Box, Button, Chip, Typography } from '@mui/material'
import WhatshotIcon from '@mui/icons-material/Whatshot'
import SectionCard from '../ui/SectionCard'
import formatNumber from '../../utils/formatNumber'
import timeAgo from '../../utils/timeAgo'
import PersonRow from './PersonRow'
import { RowList } from './ListRow'

const smallChipSx = { height: 20, fontSize: '0.68rem' }

function friendCountLabel(count) {
  return `${count} friend${count !== 1 ? 's' : ''}`
}

/** The viewer's friends with level, streak, XP and when they last played; each can be removed. */
export default function FriendsList({ friends, actions }) {
  const hasFriends = friends.length > 0

  return (
    <SectionCard
      title="Your Friends"
      subtitle={hasFriends ? friendCountLabel(friends.length) : null}
      empty={!hasFriends}
      emptyText="No friends yet. Send a request to get started!"
      isList={false}
    >
      <RowList label="Your friends">
        {friends.map(friend => (
          <PersonRow key={friend.userId} userId={friend.userId} username={friend.username} secondary={<FriendStats friend={friend} />}>
            <Button size="small" variant="outlined" onClick={() => actions.removeFriend(friend)} disabled={actions.isFriendBusy(friend)}>
              Remove
            </Button>
          </PersonRow>
        ))}
      </RowList>
    </SectionCard>
  )
}

function FriendStats({ friend }) {
  const streak = friend.streak ?? 0
  const lastSeen = friend.lastSubmissionAt ? `played ${timeAgo(friend.lastSubmissionAt)}` : 'not played yet'

  return (
    <Box component="span" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
      <Chip label={`Lv ${friend.level ?? 1}`} size="small" color="primary" sx={smallChipSx} />
      {streak > 0 && (
        <Chip icon={<WhatshotIcon sx={{ fontSize: '12px !important' }} />} label={streak} aria-label={`${streak}-day streak`} size="small" color="warning" sx={smallChipSx} />
      )}
      <Typography variant="caption" component="span" sx={{ color: 'text.secondary' }}>
        {formatNumber(friend.totalXp ?? 0)} XP · {lastSeen}
      </Typography>
    </Box>
  )
}
