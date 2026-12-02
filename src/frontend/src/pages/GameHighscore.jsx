import React from 'react'
import { useParams } from 'react-router-dom'
import { Typography, Box } from '@mui/material'
import AppButton from '../components/ui/AppButton'
import Loading from '../components/ui/Loading'
import NotFound from '../components/ui/NotFound'
import HiddenScoresCard from '../components/ui/HiddenScoresCard'
import HighscoreLayout from '../components/GameSubmissions/HighscoreLayout'
import useGame from '../hooks/useGame'
import useGameHighscores from '../hooks/useGameHighscores'

const PAGE = {
  key: 'highscore',
  title: 'Highscores',
  subtitle: 'The best scores ever submitted for this game.',
  emptyText: 'No highscores yet.',
  errorText: 'Failed to load highscores.',
}

export default function GameHighscore() {
  const { gameId } = useParams()
  const { game, hasSubmittedForLatest, notFound, error, loading, refresh } = useGame(gameId)
  const { highscores, error: highscoreError, retry } = useGameHighscores(gameId, { hasGame: !!game, hasSubmittedForLatest })

  if (notFound) return <NotFound message="Game not found" />
  if (!game && error) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography gutterBottom>Failed to load this game.</Typography>
        <AppButton onClick={refresh}>Retry</AppButton>
      </Box>
    )
  }
  if (loading || !game) return <Loading />

  return (
    <HighscoreLayout
      game={game}
      page={PAGE}
      results={{ highscores, error: highscoreError, onRetry: retry }}
      notice={!hasSubmittedForLatest && <HiddenScoresCard gameId={game.id} />}
    />
  )
}
