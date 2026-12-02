import React from 'react'
import { Box, Typography } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import GameRow from './GameRow'
import SectionCard from '../ui/SectionCard'
import useNow from '../../hooks/useNow'
import { gameAccentColor, surfaceRadius } from '../../styles/tokens'
import { formatTimeLeft, msUntilReset, scoringWindowOf } from '../../utils/scoringWindow'

const MINUTE_MS = 60 * 1000

/**
 * Today's favourites: how many are done, one coloured segment per finished
 * favourite, and the ones still to play with their time left.
 *
 * @param {{ favoriteGames: object[], playerCountByGameId: Map<number, number> }} props
 */
export default function FavoritesCard({ favoriteGames, playerCountByGameId }) {
  const now = useNow(MINUTE_MS)
  const doneCount = favoriteGames.filter(game => game.hasSubmittedForLatest).length
  const pendingGames = favoriteGames.filter(game => !game.hasSubmittedForLatest)
  const hasFavorites = favoriteGames.length > 0

  return (
    <SectionCard title="Today's Favorites" isList={false} empty={!hasFavorites} emptyText="Star games to track them here.">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 0.5, pb: 1.25 }}>
        <Box sx={{ flexShrink: 0 }}>
          <Typography component="span" sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 34, lineHeight: 1 }}>
            {doneCount} / {favoriteGames.length}
          </Typography>
          <Typography component="span" variant="caption" sx={{ color: 'text.secondary', ml: 0.5 }}>done</Typography>
        </Box>
        <ProgressSegments games={favoriteGames} doneCount={doneCount} />
      </Box>
      <Typography variant="overline" component="h3" sx={{ color: 'text.secondary', fontWeight: 600, px: 0.5 }}>Pending favorites</Typography>
      {pendingGames.length === 0
        ? <Typography variant="body2" sx={{ color: 'text.secondary', px: 1, py: 1 }}>All favourites submitted today. Nice.</Typography>
        : pendingGames.map(game => <GameRow key={game.id} game={game} caption={pendingCaption(game, playerCountByGameId, now)} />)}
    </SectionCard>
  )
}

function ProgressSegments({ games, doneCount }) {
  const theme = useTheme()
  const percentDone = Math.round((doneCount / games.length) * 100)
  return (
    <Box
      role="progressbar"
      aria-label={`${doneCount} of ${games.length} favourites submitted`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentDone}
      sx={{ display: 'flex', gap: 0.5, flex: 1 }}
    >
      {games.map(game => (
        <Box
          key={game.id}
          title={game.name}
          sx={{ flex: 1, height: 10, borderRadius: surfaceRadius.item, bgcolor: game.hasSubmittedForLatest ? gameAccentColor(game.id, theme.palette.mode) : alpha(theme.palette.text.primary, 0.08) }}
        />
      ))}
    </Box>
  )
}

function pendingCaption(game, playerCountByGameId, now) {
  const window = scoringWindowOf(game)
  const players = playerCountByGameId.get(game.id) ?? 0
  const timeLeft = window ? `${formatTimeLeft(msUntilReset(window, now))} left · ` : ''
  return `${timeLeft}${players} played`
}
