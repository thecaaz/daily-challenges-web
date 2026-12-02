import React, { useState } from 'react'
import { Box, ButtonBase, Skeleton, Tooltip, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import PlayerAvatar from '../../ui/PlayerAvatar'
import useHeadToHead from '../../../hooks/useHeadToHead'
import { describeRun, formatRecord } from '../../../utils/headToHeadText'
import formatNumber from '../../../utils/formatNumber'
import { viewerRowOf } from '../../../utils/dayTable'
import { dashboardRadius } from '../../../styles/tokens'

const headingSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 18 }
const bigSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 40, lineHeight: 1 }

/**
 * The viewer's all-time record against one friend, picked from the friends
 * row; by default the friend placed best in today's table. Remount it (key)
 * per game to go back to that default.
 *
 * @param {{ viewerId: number, friends: object[], game: object, table: object }} props
 */
export default function HeadToHeadCard({ viewerId, friends, game, table }) {
  const [pickedRivalId, setPickedRivalId] = useState(null)
  const rivalId = pickedRivalId ?? defaultRivalId(friends, table)
  const rival = friends.find(friend => friend.userId === rivalId)

  return (
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: dashboardRadius.tile, p: { xs: 1.5, sm: 2 } }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1 }}>
        <Typography component="h3" sx={headingSx}>Head-to-head</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>all time, days you both played</Typography>
      </Box>
      {rival
        ? <>
            <RivalPicker friends={friends} rivalId={rivalId} onPick={setPickedRivalId} />
            <RivalRecord viewerId={viewerId} rival={rival} game={game} table={table} />
          </>
        : <NoFriendsYet />}
    </Box>
  )
}

function RivalPicker({ friends, rivalId, onPick }) {
  return (
    <Box role="group" aria-label="Choose a rival" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, my: 1 }}>
      {friends.map(friend => {
        const isPicked = friend.userId === rivalId
        return (
          <Tooltip key={friend.userId} title={friend.username}>
            <ButtonBase
              aria-pressed={isPicked}
              aria-label={`Compare with ${friend.username}`}
              onClick={() => onPick(friend.userId)}
              sx={{ borderRadius: '50%', p: 0.5, '& .MuiAvatar-root': { boxShadow: theme => isPicked ? `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 4px ${theme.palette.text.primary}` : 'none' } }}
            >
              <PlayerAvatar userId={friend.userId} username={friend.username} size={34} />
            </ButtonBase>
          </Tooltip>
        )
      })}
    </Box>
  )
}

function RivalRecord({ viewerId, rival, game, table }) {
  const { headToHead, loading } = useHeadToHead(viewerId, rival.userId)

  if (loading) return <Skeleton variant="rounded" height={88} />
  if (!headToHead || headToHead.record.meetings === 0) {
    return (
      <EmptyNote text={`No shared games with ${rival.username} yet.`}>
        <TodayLine rival={rival} game={game} table={table} />
      </EmptyNote>
    )
  }

  const { record, currentRun } = headToHead
  const gameRecord = headToHead.games.find(entry => entry.gameId === game.id)?.record

  return (
    <Box sx={{ textAlign: 'center' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' }}>
        <Box><Typography sx={bigSx}>{record.wins}</Typography><Typography variant="caption" sx={{ color: 'text.secondary' }}>You</Typography></Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>vs</Typography>
        <Box><Typography sx={bigSx}>{record.losses}</Typography><Typography variant="caption" sx={{ color: 'text.secondary' }}>{rival.username}</Typography></Box>
      </Box>
      <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 1 }}>
        {gameRecord ? `In ${game.name}: ${formatRecord(gameRecord)}` : `No meetings in ${game.name} yet`}
        {currentRun && ` · ${describeRun(currentRun, viewerId)}`}
      </Typography>
      <TodayLine rival={rival} game={game} table={table} />
      <Typography variant="caption" component={Link} to={`/users/${rival.userId}`} sx={{ color: 'primary.main', fontWeight: 600 }}>
        {rival.username}'s profile
      </Typography>
    </Box>
  )
}

function TodayLine({ rival, game, table }) {
  const rivalRow = table.rows.find(row => row.userId === rival.userId)
  const viewerRow = viewerRowOf(table.rows)
  return (
    <Typography variant="caption" component="p" sx={{ color: 'text.secondary', my: 0.5 }}>
      {describeToday(rival, game, rivalRow, viewerRow)}
    </Typography>
  )
}

function EmptyNote({ text, children }) {
  return (
    <Box sx={{ textAlign: 'center', py: 1 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>{text}</Typography>
      {children}
    </Box>
  )
}

function NoFriendsYet() {
  return (
    <EmptyNote text="Add a friend to compare your record.">
      <Typography variant="caption" component={Link} to="/friends" sx={{ color: 'primary.main', fontWeight: 600 }}>Find friends</Typography>
    </EmptyNote>
  )
}

function describeToday(rival, game, rivalRow, viewerRow) {
  if (!rivalRow) return `${rival.username} hasn't played ${game.name} today`
  if (rivalRow.score == null) return `${rival.username} played ${game.name} today`
  if (viewerRow?.score != null) return `Today in ${game.name}: ${formatNumber(viewerRow.score)} vs ${formatNumber(rivalRow.score)}`
  return `${rival.username} scored ${formatNumber(rivalRow.score)} in ${game.name} today`
}

function defaultRivalId(friends, table) {
  const friendIds = new Set(friends.map(friend => friend.userId))
  const bestFriendRow = table.rows.find(row => friendIds.has(row.userId))
  return bestFriendRow?.userId ?? friends[0]?.userId ?? null
}
