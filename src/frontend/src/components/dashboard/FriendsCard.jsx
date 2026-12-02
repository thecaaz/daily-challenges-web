import React from 'react'
import { Box, Chip, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import WhatshotIcon from '@mui/icons-material/Whatshot'
import SectionCard from '../ui/SectionCard'
import PlayerAvatar from '../ui/PlayerAvatar'
import AppButton from '../ui/AppButton'
import parseUtcDate from '../../utils/parseUtcDate'
import timeAgo from '../../utils/timeAgo'
import { surfaceRadius } from '../../styles/tokens'

const RECENTLY_ACTIVE_MS = 30 * 60 * 1000

/** The viewer's friends with level, streak and when they last played. */
export default function FriendsCard({ friends }) {
  return (
    <SectionCard
      title="Friends"
      action={<AppButton to="/friends" size="small" variant="text">Add friends</AppButton>}
      empty={friends.length === 0}
      emptyText="No friends yet. Add some!"
      isList={false}
    >
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {friends.map(friend => <FriendItem key={friend.userId} friend={friend} />)}
      </Box>
    </SectionCard>
  )
}

function FriendItem({ friend }) {
  const isRecentlyActive = friend.lastSubmissionAt && Date.now() - parseUtcDate(friend.lastSubmissionAt).getTime() < RECENTLY_ACTIVE_MS
  const lastSeen = friend.lastSubmissionAt ? timeAgo(friend.lastSubmissionAt) : 'never active'

  return (
    <Box
      component="li"
      sx={{ display: 'grid', gridTemplateColumns: '36px minmax(0, 1fr) auto', gap: 1.25, alignItems: 'center', p: 0.75, borderRadius: surfaceRadius.item, minHeight: 52, '&:hover': { bgcolor: 'action.hover' } }}
    >
      <PlayerAvatar userId={friend.userId} username={friend.username} size={36} />
      <Box sx={{ minWidth: 0 }}>
        <Typography component={Link} to={`/users/${friend.userId}`} variant="body2" noWrap sx={{ display: 'block', fontWeight: 600, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
          {friend.username}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
          <Chip label={`Lv ${friend.level}`} size="small" color="primary" sx={{ height: 18, fontSize: '0.65rem' }} />
          {friend.streak > 0 && (
            <Chip icon={<WhatshotIcon sx={{ fontSize: '12px !important' }} />} label={friend.streak} size="small" color="warning" sx={{ height: 18, fontSize: '0.65rem' }} />
          )}
        </Box>
      </Box>
      <Typography variant="caption" sx={{ color: isRecentlyActive ? 'success.main' : 'text.secondary', fontWeight: isRecentlyActive ? 600 : 400, textAlign: 'right' }}>
        {lastSeen}
      </Typography>
    </Box>
  )
}
