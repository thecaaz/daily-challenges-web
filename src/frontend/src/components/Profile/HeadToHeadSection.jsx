import React from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import useHeadToHead from '../../hooks/useHeadToHead'
import { describeRecord, describeRun, formatRecord } from '../../utils/headToHeadText'
import { surfaceRadius, leaderCrownColor } from '../../styles/tokens'
import SectionCard from '../ui/SectionCard'
import { bigNumberSx } from '../Friends/socialStyles'
import HeadToHeadGameList from './HeadToHeadGameList'

const runIconSx = { color: leaderCrownColor, fontSize: '1.1rem' }
const recordNumberSx = { ...bigNumberSx, fontSize: { xs: 44, sm: 52 } }

/**
 * The viewer's record against the profile's user (`opponentId`): overall
 * W–L, the current run and a per-game list. A quiet line when they have not
 * met yet; nothing when the record cannot be loaded.
 */
export default function HeadToHeadSection({ viewerId, opponentId }) {
  const { headToHead, loading } = useHeadToHead(viewerId, opponentId)

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
  if (!headToHead) return null

  const hasMet = headToHead.record.meetings > 0

  return (
    <SectionCard title="Head-to-head" subtitle="all time, days you both played" isList={false}>
      {hasMet
        ? <HeadToHeadSummary headToHead={headToHead} viewerId={viewerId} />
        : <NoMeetings opponentUsername={headToHead.opponentUsername} />}
    </SectionCard>
  )
}

function NoMeetings({ opponentUsername }) {
  return (
    <Typography variant="body2" sx={{ color: 'text.secondary', px: 0.5, pb: 1 }}>
      No meetings with {opponentUsername} yet. Play the same game on the same day to start a series.
    </Typography>
  )
}

function HeadToHeadSummary({ headToHead, viewerId }) {
  const { games } = headToHead

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '260px minmax(0, 1fr)' }, gap: { xs: 1.5, md: 2.5 }, alignItems: 'start', px: 0.5, pb: 0.5 }}>
      <OverallRecord headToHead={headToHead} viewerId={viewerId} />
      <HeadToHeadGameList games={games} viewerId={viewerId} />
    </Box>
  )
}

function OverallRecord({ headToHead, viewerId }) {
  const { record, currentRun, lastMeetingDay, opponentUsername } = headToHead

  return (
    <Box sx={{ textAlign: 'center', p: 2, borderRadius: surfaceRadius.tile, bgcolor: 'action.hover' }}>
      <Typography component="p" aria-label={describeRecord(record)} sx={recordNumberSx}>
        {formatRecord(record)}
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mt: 0.5 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>You</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>vs</Typography>
        <Typography variant="caption" noWrap sx={{ color: 'text.secondary', fontWeight: 600 }}>{opponentUsername}</Typography>
      </Box>
      <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 1 }}>W–L vs {opponentUsername}</Typography>
      {currentRun && (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mt: 0.5 }}>
          <EmojiEventsIcon sx={runIconSx} aria-hidden />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{describeRun(currentRun, viewerId)}</Typography>
        </Box>
      )}
      {lastMeetingDay && <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 0.5 }}>Last met on {lastMeetingDay}</Typography>}
    </Box>
  )
}
