import React from 'react'
import { Link } from 'react-router-dom'
import { Box, Paper, Tooltip, Typography } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import AppButton from '../AppButton'
import PlayButton from '../PlayButton'
import FavoriteButton from '../FavoriteButton'
import GamePlate from '../GamePlate'
import { ExtensionPill, ResetPill, RulePill } from './GamePills'
import useAdapter from '../../../hooks/useAdapter'
import getTokens, { surfaceRadius } from '../../../styles/tokens'

const cardSx = {
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
  height: '100%',
  p: 1.5,
  borderRadius: surfaceRadius.card,
  transition: 'border-color 150ms ease',
  '&:hover': { borderColor: theme => getTokens(theme.palette.mode).lineStrong },
}
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 21, lineHeight: 1.2 }
const titleLinkSx = { color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }

/**
 * A game tile: its letterboxed image, name, rule and reset pills, the
 * favourite star and the submit and play buttons. The buttons sit beside the
 * links, never inside them: a button can't be nested in an <a>.
 */
export default function GameCard({ game }) {
  const adapter = useAdapter(game?.url)

  return (
    <Paper elevation={0} component="article" sx={cardSx}>
      <Box component={Link} to={`/games/${game.id}`} tabIndex={-1} aria-hidden="true" sx={{ display: 'block', borderRadius: surfaceRadius.tile }}>
        <GamePlate game={game} width="100%" height={{ xs: 92, sm: 112 }} radius={surfaceRadius.tile} padding={1.5} />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, px: 0.5, minWidth: 0 }}>
        <Typography component="h2" noWrap sx={titleSx}>
          <Box component={Link} to={`/games/${game.id}`} sx={titleLinkSx}>{game.name}</Box>
        </Typography>
        {game.hasSubmittedForLatest && (
          <Tooltip title="Already submitted today">
            <CheckCircleIcon aria-label="submitted" sx={{ fontSize: 18, color: 'success.main', flexShrink: 0 }} />
          </Tooltip>
        )}
        <Box sx={{ flex: 1 }} />
        <FavoriteButton game={game} activeIconSx={{ color: 'warning.main' }} inactiveIconSx={{ color: 'text.secondary' }} />
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, px: 0.5 }}>
        <RulePill game={game} />
        <ResetPill game={game} />
        {adapter && <ExtensionPill adapter={adapter} />}
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 'auto', px: 0.5, pb: 0.5 }}>
        <SubmitScoreButton game={game} />
        {game.url && <PlayButton game={game} adapter={adapter} />}
      </Box>
    </Paper>
  )
}

function SubmitScoreButton({ game }) {
  const hasSubmitted = Boolean(game.hasSubmittedForLatest)
  const label = hasSubmitted ? 'Already submitted today' : 'Submit score'

  return (
    <AppButton
      to={hasSubmitted ? undefined : `/submit/${game.id}`}
      variant="contained"
      color="primary"
      size="small"
      startIcon={<EmojiEventsIcon />}
      disabled={hasSubmitted}
      aria-label={label}
    >
      {hasSubmitted ? 'Submitted' : 'Submit Score'}
    </AppButton>
  )
}
