import React from 'react'
import { Alert, Box, CircularProgress, Stack, Typography } from '@mui/material'
import AppButton from '../components/ui/AppButton'
import PageHeader from '../components/ui/PageHeader'
import useRequireAuth from '../hooks/useRequireAuth'
import useFavoritesPlayer from '../hooks/useFavoritesPlayer'
import SubmissionForm from '../components/SubmissionForm/SubmissionForm'
import GameIframePlayer from '../components/ui/GameIframePlayer'
import PlayerToolbar from '../components/dashboard/PlayerToolbar'
import FlightPath from '../components/missionControl/FlightPath'
import FlightDebrief from '../components/missionControl/FlightDebrief'
import ConsolePanel from '../components/ui/ConsolePanel'
import { displayFont } from '../styles/tokens'

const PLAYER_SUBTITLE = 'Plays your pending favorites one after another inside the app, through the extension.'
const noticeSx = { textAlign: 'center', px: 2, py: { xs: 4, sm: 6 } }
const noticeTitleSx = { fontFamily: displayFont, fontWeight: 800, fontSize: 30, lineHeight: 1.1, mb: 1 }

function PlayerHeader() {
  return <PageHeader eyebrow="Launch sequence" title="Favorites player" subtitle={PLAYER_SUBTITLE} />
}

function PlayerNotice({ title, children }) {
  return (
    <Box>
      <PlayerHeader />
      <ConsolePanel sx={noticeSx}>
        <Typography component="h2" sx={noticeTitleSx}>{title}</Typography>
        {children}
        <AppButton to="/" variant="contained">Back to Mission Control</AppButton>
      </ConsolePanel>
    </Box>
  )
}

function CurrentGame({ player }) {
  const { current, currentUrl, iframeRef, isMaximized, setIsMaximized, land, cancelSubmission } = player
  const { showSubmission, score, capturedFile } = player.capture

  if (!currentUrl) return <Typography sx={{ color: 'text.secondary', py: 2 }}>No playable URL for this game.</Typography>
  if (showSubmission) {
    return (
      <SubmissionForm
        key={current.id}
        gameId={current.id}
        initialScore={score}
        initialScreenshot={capturedFile}
        hasSubmitted={current.hasSubmittedForLatest}
        onCancel={cancelSubmission}
        onSubmitted={land}
      />
    )
  }
  return (
    <GameIframePlayer
      key={current.id}
      src={currentUrl}
      title={current.name}
      iframeRef={iframeRef}
      isMaximized={isMaximized}
      onRestore={() => setIsMaximized(false)}
    />
  )
}

export default function DashboardPlay() {
  const { user, loading: authLoading } = useRequireAuth()
  const player = useFavoritesPlayer(user?.id, { enabled: !authLoading })
  const { favorites, queue, outcomes, isFinished } = player
  const { showSubmission, captureError } = player.capture

  if (authLoading || favorites.loading || favorites.checkingPlayable) {
    return <Box sx={{ mt: 6, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>
  }

  if (favorites.error) {
    return (
      <PlayerNotice title="Couldn't load your favorites">
        <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }} action={<AppButton color="inherit" size="small" onClick={favorites.reload}>Retry</AppButton>}>
          Could not load your favorite games.
        </Alert>
      </PlayerNotice>
    )
  }

  if (queue.length === 0) {
    return (
      <PlayerNotice title="Nothing to play">
        <Typography sx={{ color: 'text.secondary', mb: 2 }}>No playable favorite games found. Make sure you have favorites and the browser extension supports the game.</Typography>
      </PlayerNotice>
    )
  }

  if (isFinished) {
    return (
      <Box>
        <PlayerHeader />
        <FlightDebrief queue={queue} outcomes={outcomes} />
      </Box>
    )
  }

  const hasCaptureFailed = showSubmission && Boolean(captureError)

  return (
    <Box>
      <PlayerHeader />
      <Stack spacing={1.5}>
        <PlayerToolbar player={player} />
        <FlightPath queue={queue} outcomes={outcomes} />
        {hasCaptureFailed && (
          <Alert severity="warning">Automatic capture failed ({captureError}). Enter the score and add a screenshot manually.</Alert>
        )}
        <CurrentGame player={player} />
      </Stack>
    </Box>
  )
}
