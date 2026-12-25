import React from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { Box, Fab, Stack, Tooltip, Typography } from '@mui/material'
import CompareArrowsIcon from '@mui/icons-material/CompareArrows'
import AppButton from '../components/ui/AppButton'
import HiddenScoresCard from '../components/ui/HiddenScoresCard'
import NotFound from '../components/ui/NotFound'
import Loading from '../components/ui/Loading'
import PageHeader from '../components/ui/PageHeader'
import GameHeader from '../components/GameHeader'
import GameSubmissionsToolbar from '../components/GameSubmissions/GameSubmissionsToolbar'
import GameSubmissionsList from '../components/GameSubmissions/GameSubmissionsList'
import SubmissionsSection from '../components/GameSubmissions/SubmissionsSection'
import SubmitScoreButton from '../components/GameSubmissions/SubmitScoreButton'
import useGame from '../hooks/useGame'
import useSelectedScoringDay from '../hooks/useSelectedScoringDay'
import useSubmissionPages from '../hooks/useSubmissionPages'
import useCompareSelection from '../hooks/useCompareSelection'

const MIN_SCREENSHOTS_TO_COMPARE = 2

/**
 * Today's scores stay hidden until the user has submitted, so today's list is
 * not even requested for them, admins included (they moderate today in /admin).
 * "All days" leaves today out for non-submitters; masked lists come back with
 * `scoresHidden`.
 */
export default function GameSubmissions() {
  const { gameId } = useParams()
  const location = useLocation()

  const { game, availableDates, hasSubmittedForLatest, notFound, error: gameError, refresh: refreshGame } = useGame(gameId)
  const currentScoringDay = game?.currentScoringDay ?? ''
  const { selectedDate, selectDate } = useSelectedScoringDay(currentScoringDay)
  const isViewingLatest = !!currentScoringDay && selectedDate === currentScoringDay
  const isLatestHidden = isViewingLatest && !hasSubmittedForLatest
  const list = useSubmissionPages({ gameId, scoringDay: selectedDate, enabled: !!game && !isLatestHidden })
  const compare = useCompareSelection(list.listKey)

  if (notFound || list.isNotFound) return <NotFound message="Game not found" />
  if (!game) return gameError ? <GameLoadError onRetry={refreshGame} /> : <Loading />

  const hasSubmittedForSelectedDay = isViewingLatest && hasSubmittedForLatest
  const screenshotCount = list.submissions.filter(s => s.screenshotUrl).length
  const canOfferCompare = !list.scoresHidden && screenshotCount >= MIN_SCREENSHOTS_TO_COMPARE
  const isTodayLeftOut = !selectedDate && !hasSubmittedForLatest
  const showsHiddenScoresNotice = list.scoresHidden || isTodayLeftOut
  const hiddenScoresCard = <HiddenScoresCard gameId={game.id} search={location.search || ''} />

  return (
    <Box>
      <PageHeader
        eyebrow="Submissions"
        title={game.name}
        actions={<>
          <AppButton to="/" variant="outlined">Back</AppButton>
          <SubmitScoreButton gameId={game.id} hasSubmitted={hasSubmittedForSelectedDay} />
        </>}
      />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <GameHeader game={game} onExpire={refreshGame} />
        <SubmissionsSection
          selectedDate={selectedDate}
          currentScoringDay={currentScoringDay}
          toolbar={<GameSubmissionsToolbar day={{ availableDates, selectedDate, selectDate }} compare={compare} canOfferCompare={canOfferCompare} />}
        >
          {isLatestHidden ? hiddenScoresCard : (
            <Stack spacing={1.5}>
              {showsHiddenScoresNotice && hiddenScoresCard}
              <GameSubmissionsList list={list} compare={compare} />
            </Stack>
          )}
        </SubmissionsSection>
      </Box>
      {compare.canCompare && <CompareFab onClick={compare.compare} />}
    </Box>
  )
}

function GameLoadError({ onRetry }) {
  return (
    <Box sx={{ textAlign: 'center', py: 6 }}>
      <Typography gutterBottom>Failed to load this game.</Typography>
      <AppButton onClick={onRetry}>Retry</AppButton>
    </Box>
  )
}

function CompareFab({ onClick }) {
  return (
    <Tooltip title="Compare selected submissions">
      <Fab color="primary" onClick={onClick} sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: (theme) => theme.zIndex.modal}}>
        <CompareArrowsIcon />
      </Fab>
    </Tooltip>
  )
}
