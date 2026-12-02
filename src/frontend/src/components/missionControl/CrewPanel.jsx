import React from 'react'
import { Box, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import SectionCard from '../ui/SectionCard'
import PlayerAvatar from '../ui/PlayerAvatar'
import parseUtcDate from '../../utils/parseUtcDate'
import timeAgo from '../../utils/timeAgo'
import { monoSmallSx } from './missionStyles'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** Panel 04: friends with level, streak and a status light for when they last played. */
export default function CrewPanel({ friends }) {
  return (
    <SectionCard
      index="04"
      title="Crew · Friends"
      action={<Typography component={Link} to="/friends" sx={{ fontWeight: 700, fontSize: 13, color: 'primary.main', textDecoration: 'none' }}>Manage</Typography>}
      empty={friends.length === 0}
      emptyText="No friends yet. Add some!"
      isList={false}
    >
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {friends.map(friend => <CrewMember key={friend.userId} friend={friend} />)}
      </Box>
    </SectionCard>
  )
}

function CrewMember({ friend }) {
  const sinceMs = friend.lastSubmissionAt ? Date.now() - parseUtcDate(friend.lastSubmissionAt).getTime() : null
  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, py: 0.75, borderBottom: '1px dashed', borderColor: 'divider', '&:last-of-type': { borderBottom: 0 } }}>
      <PlayerAvatar userId={friend.userId} username={friend.username} size={34} shape="rounded" />
      <Box sx={{ minWidth: 0 }}>
        <Typography component={Link} to={`/users/${friend.userId}`} sx={{ fontWeight: 600, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
          {friend.username}
        </Typography>
        <Box component="small" sx={{ ...monoSmallSx, display: 'flex', alignItems: 'center', gap: 0.5 }}>
          LV {friend.level}
          {friend.streak > 1 && (
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', color: 'warning.main' }}>
              · <LocalFireDepartmentIcon sx={{ fontSize: 11 }} />{friend.streak}
            </Box>
          )}
        </Box>
      </Box>
      <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.75, ...monoSmallSx, whiteSpace: 'nowrap' }}>
        <StatusLight sinceMs={sinceMs} />
        {friend.lastSubmissionAt ? timeAgo(friend.lastSubmissionAt) : 'never active'}
      </Box>
    </Box>
  )
}

function StatusLight({ sinceMs }) {
  const isOn = sinceMs != null && sinceMs < HOUR_MS
  const isRecent = sinceMs != null && sinceMs < DAY_MS
  return (
    <Box
      component="i"
      aria-hidden="true"
      sx={theme => ({
        width: 8,
        height: 8,
        borderRadius: '50%',
        flexShrink: 0,
        bgcolor: isOn ? 'success.main' : isRecent ? 'secondary.dark' : 'text.secondary',
        boxShadow: isOn ? `0 0 8px ${theme.palette.success.main}` : 'none',
      })}
    />
  )
}
