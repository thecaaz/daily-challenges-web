import React from 'react'
import { Box, Typography } from '@mui/material'
import SectionCard from '../ui/SectionCard'
import MissionGameRow from './MissionGameRow'
import RankReadout from './RankReadout'
import formatNumber from '../../utils/formatNumber'
import timeAgo from '../../utils/timeAgo'
import { formatTimeLeft, msUntilReset, scoringWindowOf } from '../../utils/scoringWindow'
import { monoSmallSx } from './missionStyles'

const MAX_NAMES = 4

const countOf = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`

/** Panel 05: the viewer's rank and score in each game they played today. */
export function YourRanksPanel({ ranks, entryOf }) {
  return (
    <LogPanel index="05" title="Your ranks today" subtitle={`${ranks.length} landed`} emptyText="No landings yet.">
      {ranks.map(rank => (
        <MissionGameRow key={rank.gameId} entry={entryOf(rank.gameId, rankGame(rank))} isCompact detail={<><RankReadout rank={rank} /><Typography component="span" sx={monoSmallSx}>{formatNumber(rank.score)}</Typography></>} />
      ))}
    </LogPanel>
  )
}

/** Panel 06: which friends played which game lately. */
export function CommsPanel({ friendActivity, entryOf }) {
  return (
    <LogPanel index="06" title="Comms · Friends' activity" subtitle={countOf(friendActivity.length, 'game')} emptyText="No friend activity in the last 7 days.">
      {friendActivity.map(activity => (
        <MissionGameRow key={activity.gameId} entry={entryOf(activity.gameId, activityGame(activity))} isCompact detail={<CommsLine submissions={activity.recentSubmissions || []} />} />
      ))}
    </LogPanel>
  )
}

/** Panel 07: games with submissions today, with player counts and time left. */
export function TrafficPanel({ recentGames, entryOf, now }) {
  return (
    <LogPanel index="07" title="Traffic · Active today" subtitle={countOf(recentGames.length, 'game')} emptyText="No games have submissions today yet.">
      {recentGames.map(activity => (
        <MissionGameRow
          key={activity.game.id}
          entry={entryOf(activity.game.id, activity.game)}
          isCompact
          detail={<Typography component="span" sx={monoSmallSx}>{countOf(activity.todayCount, 'player')} today{timeLeftNote(activity.game, now)}</Typography>}
        />
      ))}
    </LogPanel>
  )
}

function LogPanel({ index, title, subtitle, emptyText, children }) {
  const isEmpty = React.Children.count(children) === 0
  return (
    <SectionCard index={index} title={title} subtitle={subtitle} empty={isEmpty} emptyText={emptyText} isList={false}>
      <Box component="ul" sx={{ m: 0, p: 0 }}>{children}</Box>
    </SectionCard>
  )
}

function CommsLine({ submissions }) {
  const names = [...new Set(submissions.map(submission => submission.username))]
  const latest = submissions[0]
  const extra = names.length - MAX_NAMES
  return (
    <Typography component="span" sx={{ ...monoSmallSx, display: 'flex', flexWrap: 'wrap', gap: '2px 10px' }}>
      {latest && <span>[{timeAgo(latest.submittedAt)}]</span>}
      <span>{names.slice(0, MAX_NAMES).join(', ').toUpperCase()}{extra > 0 ? ` +${extra}` : ''}</span>
    </Typography>
  )
}

function timeLeftNote(game, now) {
  const window = scoringWindowOf(game)
  return window ? ` · T-${formatTimeLeft(msUntilReset(window, now))}` : ''
}

function rankGame(rank) {
  return { id: rank.gameId, name: rank.gameName, imageUrl: rank.gameImageUrl, hasSubmittedForLatest: true }
}

function activityGame(activity) {
  return {
    id: activity.gameId,
    name: activity.gameName,
    imageUrl: activity.gameImageUrl,
    url: activity.gameUrl,
    isFavorite: activity.isFavorite,
    hasSubmittedForLatest: activity.hasSubmittedForLatest,
  }
}
