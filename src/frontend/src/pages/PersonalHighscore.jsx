import React from 'react'
import { useParams } from 'react-router-dom'
import { Typography, Box } from '@mui/material'
import AppButton from '../components/ui/AppButton'
import HighscoreLayout from '../components/GameSubmissions/HighscoreLayout'
import useRequireAuth from '../hooks/useRequireAuth'
import useGame from '../hooks/useGame'
import usePersonalHighscores from '../hooks/usePersonalHighscores'
import NotFound from '../components/ui/NotFound'
import Loading from '../components/ui/Loading'

const PAGE = {
  key: 'personal-highscore',
  title: 'Your Highscores',
  subtitle: 'Your own best scores in this game.',
  emptyText: 'You have no submissions yet.',
  errorText: 'Failed to load your highscores.',
}

export default function PersonalHighscore() {
  const { gameId } = useParams()
  const { user, loading: authLoading } = useRequireAuth()
  const { game, notFound, error, loading: gameLoading, refresh } = useGame(gameId)
  const { highscores, error: highscoreError, retry } = usePersonalHighscores(gameId, {
    userId: user?.id ?? null,
    authLoading,
    hasGame: !!game,
  })

  if (notFound) return <NotFound message="Game not found" />
  if (!game && error) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography gutterBottom>Failed to load this game.</Typography>
        <AppButton onClick={refresh}>Retry</AppButton>
      </Box>
    )
  }
  if (authLoading || gameLoading || !game) return <Loading />

  return <HighscoreLayout game={game} page={PAGE} results={{ highscores, error: highscoreError, onRetry: retry }} />
}
