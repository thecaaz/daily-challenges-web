import React from 'react'
import { Box, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import GamePlate from '../ui/GamePlate'
import AppButton from '../ui/AppButton'
import { ResetPill, RulePill } from '../ui/GameCard/GamePills'
import { surfaceRadius } from '../../styles/tokens'
import ConsolePanel from '../ui/ConsolePanel'

const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 21, lineHeight: 1.2 }

/**
 * A compact card about a game for a page's side column: its plate, name,
 * rule and reset pills and `links` (buttons) to its other pages.
 */
export default function GameSideCard({ game, links }) {
  return (
    <ConsolePanel component="aside" aria-label={`About ${game.name}`} sx={{ p: { xs: 1.5, sm: 2 }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <GamePlate game={game} width="100%" height={96} radius={surfaceRadius.tile} padding={1.5} />
      <Typography component="h2" sx={titleSx}>
        <Box component={Link} to={`/games/${game.id}`} sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{game.name}</Box>
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
        <RulePill game={game} />
        <ResetPill game={game} />
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {links}
      </Box>
    </ConsolePanel>
  )
}

/** The usual links of a game page's side card, without the one to `currentPage`. */
export function GamePageLinks({ gameId, currentPage }) {
  const pages = [
    { key: 'submissions', to: `/games/${gameId}`, label: 'Submissions' },
    { key: 'highscore', to: `/games/${gameId}/highscore`, label: 'Highscores' },
    { key: 'personal-highscore', to: `/games/${gameId}/personal-highscore`, label: 'Your Highscores' },
  ]
  return pages
    .filter(page => page.key !== currentPage)
    .map(page => <AppButton key={page.key} to={page.to} variant="outlined" size="small">{page.label}</AppButton>)
}
