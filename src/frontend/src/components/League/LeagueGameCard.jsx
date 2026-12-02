import React from 'react'
import { Box, CardActionArea, Paper, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import GamePlate from '../ui/GamePlate'
import RankMedal, { isOnPodium } from '../ui/RankMedal'
import timeAgo from '../../utils/timeAgo'
import formatNumber from '../../utils/formatNumber'
import RecentPlaysBar from './RecentPlaysBar'
import { surfaceRadius, leaderCrownColor } from '../../styles/tokens'
import { bigNumberSx, cardHeadingSx } from '../Friends/socialStyles'

const cardSx = {
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: surfaceRadius.tile,
  overflow: 'hidden',
  transition: 'border-color 150ms ease',
  '&:hover': { borderColor: 'primary.main' },
}

const leaderCardSx = { borderColor: leaderCrownColor, boxShadow: theme => `inset 0 0 0 1px ${leaderCrownColor(theme)}` }

const actionAreaSx = { flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', gap: 1.5, p: 1.75, borderRadius: 0 }

const stopPropagation = (event) => event.stopPropagation()

/**
 * One game in a league's games tab. Clicking the card calls `onSelect(gameId)`;
 * clicking a recent-plays bar calls `onSelect(gameId, isoDate)` to jump to that
 * day's leaderboard.
 */
export default function LeagueGameCard({ summary, onSelect }) {
  const { gameId, lastPlayedAt, myRank, recentPlays, recentPlayDays } = summary
  const hasRecentPlays = recentPlays && recentPlays.length > 0

  return (
    <Paper elevation={0} sx={[cardSx, myRank === 1 && leaderCardSx]}>
      <CardActionArea onClick={() => onSelect(gameId)} sx={actionAreaSx}>
        <GameTitle summary={summary} />
        <GameStats summary={summary} />
        {hasRecentPlays && (
          <Box onClick={stopPropagation}>
            <RecentPlaysBar
              recentPlays={recentPlays}
              recentPlayDays={recentPlayDays}
              onDayClick={(isoDate) => onSelect(gameId, isoDate)}
            />
          </Box>
        )}
      </CardActionArea>
      <LastPlayed lastPlayedAt={lastPlayedAt} />
    </Paper>
  )
}

function GameTitle({ summary }) {
  const { gameId, gameName, iconUrl, playCount, myRank } = summary
  const playsLabel = `${formatNumber(playCount)} play${playCount !== 1 ? 's' : ''}`

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <GamePlate game={{ name: gameName, imageUrl: iconUrl }} width={76} height={36} alt={gameName} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          component={Link}
          to={`/games/${gameId}`}
          onClick={stopPropagation}
          noWrap
          sx={{ ...cardHeadingSx, display: 'block', textDecoration: 'none', color: 'inherit', '&:hover': { textDecoration: 'underline' } }}
        >
          {gameName}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{playsLabel}</Typography>
      </Box>
      <MyRank rank={myRank} />
    </Box>
  )
}

function MyRank({ rank }) {
  if (rank == null) return null
  if (isOnPodium(rank)) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, flexShrink: 0 }}>
        {rank === 1 && <Box component="span" role="img" aria-label="Leader" sx={{ color: leaderCrownColor, fontSize: 18 }}>♛</Box>}
        <RankMedal rank={rank} />
      </Box>
    )
  }
  return <Typography aria-label={`Rank ${rank}`} sx={{ ...bigNumberSx, fontSize: 18, color: 'text.secondary', flexShrink: 0 }}>#{rank}</Typography>
}

function GameStats({ summary }) {
  const { myBestScore, topScore } = summary
  const hasPlayed = myBestScore != null

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1, py: 1, borderTop: '1px solid', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Stat label="My best">
        {hasPlayed ? myBestScore : <Typography component="span" variant="body2" sx={{ color: 'text.disabled', fontWeight: 600 }}>Not played</Typography>}
      </Stat>
      {topScore != null && <Stat label="Top score">{topScore}</Stat>}
    </Box>
  )
}

function Stat({ label, children }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography component="div" noWrap sx={{ ...bigNumberSx, fontSize: 22, height: 26, display: 'flex', alignItems: 'center' }}>{children}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{label}</Typography>
    </Box>
  )
}

function LastPlayed({ lastPlayedAt }) {
  return (
    <Box sx={{ px: 1.75, pb: 1.5 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {lastPlayedAt ? `Last played ${timeAgo(lastPlayedAt)}` : 'Not played recently'}
      </Typography>
    </Box>
  )
}
