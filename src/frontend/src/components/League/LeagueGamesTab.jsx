import React from 'react'
import { Box, Typography, Button, Alert, Skeleton, CircularProgress } from '@mui/material'
import LeagueGameCard from './LeagueGameCard'
import PeriodToggle from './PeriodToggle'
import { cardGridSx } from '../Friends/socialStyles'
import { surfaceRadius } from '../../styles/tokens'

const SKELETON_CARD_COUNT = 3
const gameGridSx = cardGridSx(250)

function playedGamesLabel(totalCount) {
  if (totalCount <= 0) return ''
  return `${totalCount} game${totalCount !== 1 ? 's' : ''} played`
}

/**
 * Games played in the league over a selectable period.
 * `summaries` is the result of `useLeagueGameSummaries`.
 */
export default function LeagueGamesTab({ summaries, onSelectGame }) {
  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
          {playedGamesLabel(summaries.totalCount)}
        </Typography>
        <PeriodToggle days={summaries.days} onChange={summaries.setDays} />
      </Box>
      <GameSummaries summaries={summaries} onSelectGame={onSelectGame} />
    </>
  )
}

function GameSummaries({ summaries, onSelectGame }) {
  const { items, totalCount, loading, error, days, loadMore, refresh } = summaries
  const hasNoGames = items.length === 0
  const hasMoreGames = items.length < totalCount

  if (loading && hasNoGames) return <GameCardSkeletons />
  if (hasNoGames && error) {
    return (
      <Alert severity="error" action={<Button color="inherit" size="small" onClick={refresh}>Retry</Button>}>
        Failed to load games.
      </Alert>
    )
  }
  if (hasNoGames) {
    return <Alert severity="info">No games played in this league in the last {days} days.</Alert>
  }

  return (
    <>
      <Box sx={gameGridSx}>
        {items.map(summary => <LeagueGameCard key={summary.gameId} summary={summary} onSelect={onSelectGame} />)}
      </Box>
      {error && (
        <Alert
          severity="error"
          sx={{ mt: 2 }}
          action={<Button color="inherit" size="small" onClick={loadMore} disabled={loading}>Retry</Button>}
        >
          Failed to load more games.
        </Alert>
      )}
      {hasMoreGames && (
        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <Button variant="outlined" onClick={loadMore} disabled={loading}>
            {loading ? <CircularProgress size={20} /> : 'Load more'}
          </Button>
        </Box>
      )}
    </>
  )
}

function GameCardSkeletons() {
  return (
    <Box sx={gameGridSx}>
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <Skeleton key={index} variant="rounded" height={200} sx={{ borderRadius: surfaceRadius.tile }} />
      ))}
    </Box>
  )
}
