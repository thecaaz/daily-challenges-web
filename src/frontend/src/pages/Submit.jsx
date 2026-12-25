import React from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Box } from '@mui/material'
import AppButton from '../components/ui/AppButton'
import PlayButton from '../components/ui/PlayButton'
import PageHeader from '../components/ui/PageHeader'
import useRequireAuth from '../hooks/useRequireAuth'
import NotFound from '../components/ui/NotFound'
import Loading from '../components/ui/Loading'
import useGame from '../hooks/useGame'
import SubmissionForm from '../components/SubmissionForm/SubmissionForm'
import GameSideCard, { GamePageLinks } from '../components/GameSubmissions/GameSideCard'
import { dashboardLayoutSx, sideColumnSx } from '../components/dashboard/dashboardLayout'

export default function Submit() {
  const { gameId } = useParams()
  const { user } = useRequireAuth()
  const { game, hasSubmittedForLatest, notFound, error, refresh } = useGame(gameId)

  if (notFound) return <NotFound message="Game not found" />
  if (error && !game) {
    return (
      <Alert severity="error" sx={{ m: 2 }} action={<AppButton color="inherit" size="small" onClick={refresh}>Retry</AppButton>}>
        Could not load this game.
      </Alert>
    )
  }
  if (!game) return <Loading />

  return (
    <Box>
      <PageHeader documentTitle={`Submit ${game.name} score`} eyebrow={game.name} title="Submit score" actions={game.url && <PlayButton game={game} />} />
      <Box sx={dashboardLayoutSx}>
        <SubmissionForm gameId={gameId} hasSubmitted={Boolean(user?.id && hasSubmittedForLatest)} />
        <Box sx={sideColumnSx}>
          <GameSideCard game={game} links={<GamePageLinks gameId={game.id} />} />
        </Box>
      </Box>
    </Box>
  )
}
