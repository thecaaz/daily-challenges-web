import React from 'react'
import { Box, Card, CardContent, CircularProgress, Typography } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import useHeadToHead from '../../hooks/useHeadToHead'
import { describeRecord, describeRun, formatRecord } from '../../utils/headToHeadText'
import { winnerGold } from '../../styles/tokens'
import HeadToHeadGameList from './HeadToHeadGameList'

const runIconSx = { color: winnerGold, fontSize: '1.1rem' }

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
    <Box component="section" aria-labelledby="head-to-head-title">
      <Typography id="head-to-head-title" variant="h6" gutterBottom>Head-to-head</Typography>
      {hasMet
        ? <HeadToHeadSummary headToHead={headToHead} viewerId={viewerId} />
        : <NoMeetings opponentUsername={headToHead.opponentUsername} />}
    </Box>
  )
}

function NoMeetings({ opponentUsername }) {
  return (
    <Typography sx={{ color: 'text.secondary' }}>
      No meetings with {opponentUsername} yet. Play the same game on the same day to start a series.
    </Typography>
  )
}

function HeadToHeadSummary({ headToHead, viewerId }) {
  const { record, currentRun, lastMeetingDay, opponentUsername, games } = headToHead
  const runText = describeRun(currentRun, viewerId)

  return (
    <Card variant="outlined">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="h4" component="p" sx={{ fontWeight: 800 }} aria-label={describeRecord(record)}>
            {formatRecord(record)}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>W–L vs {opponentUsername}</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
          {currentRun && <EmojiEventsIcon sx={runIconSx} aria-hidden />}
          <Typography variant="body2">{runText}</Typography>
        </Box>
        {lastMeetingDay && <Typography variant="caption" sx={{ color: 'text.secondary' }}>Last met on {lastMeetingDay}</Typography>}
        <HeadToHeadGameList games={games} viewerId={viewerId} />
      </CardContent>
    </Card>
  )
}
