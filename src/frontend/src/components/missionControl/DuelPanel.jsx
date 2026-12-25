import React from 'react'
import { Box, ButtonBase, Skeleton, Tooltip, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import SectionCard from '../ui/SectionCard'
import PlayerAvatar from '../ui/PlayerAvatar'
import AppButton from '../ui/AppButton'
import useHeadToHead from '../../hooks/useHeadToHead'
import useRival from '../../hooks/useRival'
import { describeRecord, describeRun, formatRecord } from '../../utils/headToHeadText'
import { describeDuelToday } from '../../utils/duelToday'
import { displayFont, monoFont } from '../../styles/tokens'
import { monoLabelSx, monoSmallSx, rowLinkSx } from './missionStyles'

const pickerSx = { display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1.5 }
const rivalButtonSx = { p: '3px', border: '2px solid transparent', borderRadius: '10px' }
const pickedRivalSx = { borderColor: 'secondary.dark' }
const scoreSx = { fontFamily: displayFont, fontWeight: 800, fontSize: 38, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }
const factSx = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1.5, py: 0.75, borderBottom: '1px dashed', borderColor: 'divider', fontSize: 13 }
const factValueSx = { fontFamily: monoFont, fontSize: 13, textAlign: 'right', color: 'text.primary' }

/**
 * Panel 04: the viewer's all-time record against one friend, overall and in
 * the game the map is locked on, with how today's round in it stands.
 *
 * @param {{ viewerId: number, friends: object[], game: object|null, table: object }} props - `table` is the
 *   game's current day, see useScoringDayTable.
 */
export default function DuelPanel({ viewerId, friends, game, table }) {
  const { rival, pickRival } = useRival(friends)

  return (
    <SectionCard index="04" title="Head-to-head" subtitle="all time" isList={false}>
      {rival
        ? <>
            {friends.length > 1 && <RivalPicker friends={friends} rivalId={rival.userId} onPick={pickRival} />}
            <Duel viewerId={viewerId} rival={rival} game={game} table={table} />
          </>
        : <NoRivalYet />}
    </SectionCard>
  )
}

function RivalPicker({ friends, rivalId, onPick }) {
  return (
    <Box role="group" aria-label="Choose a rival" sx={pickerSx}>
      {friends.map(friend => {
        const isPicked = friend.userId === rivalId
        return (
          <Tooltip key={friend.userId} title={friend.username}>
            <ButtonBase aria-pressed={isPicked} aria-label={`Compare with ${friend.username}`} onClick={() => onPick(friend.userId)} sx={[rivalButtonSx, isPicked && pickedRivalSx]}>
              <PlayerAvatar userId={friend.userId} username={friend.username} size={34} shape="rounded" />
            </ButtonBase>
          </Tooltip>
        )
      })}
    </Box>
  )
}

function Duel({ viewerId, rival, game, table }) {
  const { headToHead, loading } = useHeadToHead(viewerId, rival.userId)

  if (loading) return <Skeleton variant="rectangular" height={168} />

  const today = game && describeDuelToday(rival, table.rows)
  if (!headToHead || headToHead.record.meetings === 0) return <NoMeetingsYet rival={rival} today={today} />

  const gameRecord = game && headToHead.games.find(entry => entry.gameId === game.id)?.record

  return (
    <>
      <Score record={headToHead.record} rival={rival} />
      <Box component="dl" sx={{ m: 0, mt: 1 }}>
        {game && <Fact label={`In ${game.name}`}>{gameRecord ? formatRecord(gameRecord) : 'never met'}</Fact>}
        {headToHead.currentRun && <Fact label="Form">{describeRun(headToHead.currentRun, viewerId)}</Fact>}
        {today && <Fact label="Today">{today}</Fact>}
      </Box>
      <ProfileLink rival={rival} />
    </>
  )
}

function Score({ record, rival }) {
  const viewerShare = (record.wins / record.meetings) * 100
  return (
    <Box role="img" aria-label={`You against ${rival.username}: ${describeRecord(record)}`}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 0.75 }}>
        <Side score={record.wins} name="You" />
        <Side score={record.losses} name={rival.username} align="right" />
      </Box>
      <Box sx={{ height: 10, display: 'flex', gap: '3px' }}>
        <Box sx={{ bgcolor: 'primary.main' }} style={{ width: `${viewerShare}%` }} />
        <Box sx={{ bgcolor: 'text.secondary', flex: 1 }} />
      </Box>
    </Box>
  )
}

function Side({ score, name, align = 'left' }) {
  return (
    <Box sx={{ textAlign: align, minWidth: 0 }}>
      <Typography component="p" noWrap sx={monoLabelSx}>{name}</Typography>
      <Typography component="p" sx={scoreSx}>{score}</Typography>
    </Box>
  )
}

function Fact({ label, children }) {
  return (
    <Box sx={factSx}>
      <Box component="dt" sx={{ color: 'text.secondary' }}>{label}</Box>
      <Box component="dd" sx={{ ...factValueSx, m: 0 }}>{children}</Box>
    </Box>
  )
}

function NoMeetingsYet({ rival, today }) {
  return (
    <>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        No meetings with {rival.username} yet. Play the same game on the same day to start a series.
      </Typography>
      {today && <Typography component="p" sx={{ ...monoSmallSx, mt: 1 }}>{today}</Typography>}
      <ProfileLink rival={rival} />
    </>
  )
}

function ProfileLink({ rival }) {
  return <Typography component={Link} to={`/users/${rival.userId}`} sx={{ ...rowLinkSx, mt: 1, fontSize: 13, color: 'primary.main' }}>Full record on {rival.username}'s profile</Typography>
}

function NoRivalYet() {
  return (
    <>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>Add a friend, and your record against them shows up here.</Typography>
      <AppButton to="/friends" variant="outlined" size="small">Find friends</AppButton>
    </>
  )
}
