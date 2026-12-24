import React from 'react'
import { Box, Chip, Tooltip, Typography } from '@mui/material'
import ScheduleIcon from '@mui/icons-material/Schedule'
import AppButton from './ui/AppButton'
import PlayButton from './ui/PlayButton'
import FavoriteButton from './ui/FavoriteButton'
import GamePlate from './ui/GamePlate'
import { ExtensionPill, RulePill } from './ui/GameCard/GamePills'
import Countdown from './Countdown'
import useAdapter from '../hooks/useAdapter'
import parseUtcDate from '../utils/parseUtcDate'
import { surfaceRadius } from '../styles/tokens'
import ConsolePanel from './ui/ConsolePanel'

const FALLBACK_DESCRIPTION = 'Compete on daily challenges — climb the leaderboard!'
const MAX_DESCRIPTION_LENGTH = 300

const headerSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'auto minmax(0, 1fr)' },
  gap: { xs: 1.5, sm: 2.5 },
  alignItems: 'center',
  p: { xs: 1.5, sm: 2 },
}
const descriptionSx = { color: 'text.secondary', whiteSpace: 'pre-line', overflowWrap: 'anywhere', maxWidth: '75ch' }
const truncatedDescriptionSx = { ...descriptionSx, cursor: 'help' }

/**
 * The text shown under the game title: the trimmed description (cut to
 * MAX_DESCRIPTION_LENGTH characters with an ellipsis) or a fallback.
 */
function truncateDescription(description) {
  const fullText = (description ?? '').trim()
  if (!fullText) return { text: FALLBACK_DESCRIPTION, fullText, isTruncated: false }
  if (fullText.length <= MAX_DESCRIPTION_LENGTH) return { text: fullText, fullText, isTruncated: false }
  return { text: `${fullText.slice(0, MAX_DESCRIPTION_LENGTH)}…`, fullText, isTruncated: true }
}

/**
 * The game's header card: its image plate, rule and reset pills, favourite
 * star, description and the play and highscore links.
 *
 * @param {object} props
 * @param {object} props.game
 * @param {() => void} [props.onExpire] - called when the scoring day resets; the parent should refetch the game.
 */
export default function GameHeader({ game, onExpire }) {
  const adapter = useAdapter(game?.url)

  if (!game) return null

  return (
    <ConsolePanel component="section" aria-label={`About ${game.name}`} sx={headerSx}>
      <GamePlate game={game} width={{ xs: '100%', sm: 220 }} height={{ xs: 88, sm: 104 }} radius={surfaceRadius.tile} padding={1.5} alt={game.name} />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: 0 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
          <RulePill game={game} />
          <ResetCountdownPill targetDate={game.currentScoringDayUtcEnd} onExpire={onExpire} />
          {adapter && <ExtensionPill adapter={adapter} />}
          <Box sx={{ flex: 1 }} />
          <FavoriteButton game={game} activeIconSx={{ color: 'warning.main' }} inactiveIconSx={{ color: 'text.secondary' }} />
        </Box>
        <GameDescription description={game.description} />
        <GameLinks game={game} adapter={adapter} />
      </Box>
    </ConsolePanel>
  )
}

function ResetCountdownPill({ targetDate, onExpire }) {
  const hasResetTime = !isNaN(parseUtcDate(targetDate).getTime())
  if (!hasResetTime) return null
  return <Chip size="small" icon={<ScheduleIcon />} label={<Countdown targetDate={targetDate} onExpire={onExpire} />} />
}

function GameLinks({ game, adapter }) {
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
      {game.url && <PlayButton game={game} adapter={adapter} variant="contained" dataTest="game-play-link" />}
      <AppButton to={`/games/${game.id}/highscore`} variant="outlined" size="small" dataTest="game-highscores-link">
        Highscores
      </AppButton>
      <AppButton to={`/games/${game.id}/personal-highscore`} variant="outlined" size="small" dataTest="game-personal-highscores-link">
        Your Highscores
      </AppButton>
    </Box>
  )
}

function GameDescription({ description }) {
  const { text, fullText, isTruncated } = truncateDescription(description)
  const descriptionText = (
    <Typography variant="body2" sx={isTruncated ? truncatedDescriptionSx : descriptionSx}>{text}</Typography>
  )

  if (!isTruncated) return descriptionText
  return <Tooltip title={fullText} arrow>{descriptionText}</Tooltip>
}
