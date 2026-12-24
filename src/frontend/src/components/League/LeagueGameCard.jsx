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
  position: 'relative',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: surfaceRadius.tile,
  overflow: 'hidden',
  transition: 'border-color 150ms ease',
  '&:hover': { borderColor: 'primary.main' },
}

const leaderCardSx = { borderColor: leaderCrownColor, boxShadow: theme => `inset 0 0 0 1px ${leaderCrownColor(theme)}` }

const paddingX = 1.75
/** Static, with a pseudo-element over the whole card: a click anywhere opens the leaderboard, without nesting the links in a button. */
const actionAreaSx = { position: 'static', flexGrow: 1, px: paddingX, py: 1.5, borderRadius: 0, '&::after': { content: '""', position: 'absolute', inset: 0 } }
const aboveActionAreaSx = { position: 'relative', zIndex: 1 }

/**
 * One game in a league's games tab. Clicking the card calls `onSelect(gameId)`
 * to open its leaderboard, a recent-plays bar `onSelect(gameId, isoDate)` to
 * jump to that day's; the name links to the game.
 */
export default function LeagueGameCard({ summary, onSelect }) {
  const { gameId, gameName, lastPlayedAt, myRank, recentPlays, recentPlayDays } = summary
  const hasRecentPlays = recentPlays && recentPlays.length > 0

  return (
    <Paper elevation={0} sx={[cardSx, myRank === 1 && leaderCardSx]}>
      <GameTitle summary={summary} />
      <CardActionArea aria-label={`Open the ${gameName} leaderboard`} onClick={() => onSelect(gameId)} sx={actionAreaSx}>
        <GameStats summary={summary} />
      </CardActionArea>
      {hasRecentPlays && (
        <Box sx={{ ...aboveActionAreaSx, px: paddingX, py: 1 }}>
          <RecentPlaysBar
            recentPlays={recentPlays}
            recentPlayDays={recentPlayDays}
            onDayClick={(isoDate) => onSelect(gameId, isoDate)}
          />
        </Box>
      )}
      <LastPlayed lastPlayedAt={lastPlayedAt} />
    </Paper>
  )
}

function GameTitle({ summary }) {
  const { gameId, gameName, iconUrl, playCount, myRank } = summary
  const playsLabel = `${formatNumber(playCount)} play${playCount !== 1 ? 's' : ''}`

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: paddingX, pt: 1.75, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
      <GamePlate game={{ name: gameName, imageUrl: iconUrl }} width={76} height={36} alt={gameName} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          component={Link}
          to={`/games/${gameId}`}
          noWrap
          sx={{ ...cardHeadingSx, ...aboveActionAreaSx, display: 'inline-block', maxWidth: '100%', verticalAlign: 'bottom', textDecoration: 'none', color: 'inherit', '&:hover': { textDecoration: 'underline' } }}
        >
          {gameName}
        </Typography>
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>{playsLabel}</Typography>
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
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
      <Stat label="My best">
        {hasPlayed ? myBestScore : <Typography component="span" variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Not played</Typography>}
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
    <Box sx={{ px: paddingX, pb: 1.5, mt: 'auto' }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {lastPlayedAt ? `Last played ${timeAgo(lastPlayedAt)}` : 'Not played recently'}
      </Typography>
    </Box>
  )
}
