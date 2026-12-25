import React from 'react'
import { Box, Typography } from '@mui/material'
import PageHeader from '../ui/PageHeader'
import SectionCard from '../ui/SectionCard'
import AppButton from '../ui/AppButton'
import PlayButton from '../ui/PlayButton'
import GameSideCard, { GamePageLinks } from './GameSideCard'
import HighscoreTable from './HighscoreTable'
import { dashboardColumnSx, dashboardLayoutSx, sideColumnSx } from '../dashboard/dashboardLayout'

/**
 * A game's highscore page: the header, the ranked `highscores` (or their
 * error / `emptyText`) with an optional `notice` above, and the game's side card.
 *
 * @param {{ game: object, page: { key: string, title: string, subtitle: string, emptyText: string, errorText: string },
 *   results: { highscores: object[], error: unknown, onRetry: () => void }, notice?: React.ReactNode }} props
 */
export default function HighscoreLayout({ game, page, results, notice }) {
  return (
    <Box>
      <PageHeader documentTitle={`${page.title} in ${game.name}`} eyebrow={game.name} title={page.title} subtitle={page.subtitle} actions={game.url && <PlayButton game={game} />} />
      <Box sx={dashboardLayoutSx}>
        <Box sx={dashboardColumnSx}>
          {notice}
          <SectionCard title="Top scores" subtitle={countLabel(results.highscores)} isList={false} empty={!results.error && results.highscores.length === 0} emptyText={page.emptyText}>
            {results.error
              ? <LoadError text={page.errorText} onRetry={results.onRetry} />
              : <HighscoreTable submissions={results.highscores} label={`${page.title} for ${game.name}`} />}
          </SectionCard>
        </Box>
        <Box sx={sideColumnSx}>
          <GameSideCard game={game} links={<GamePageLinks gameId={game.id} currentPage={page.key} />} />
        </Box>
      </Box>
    </Box>
  )
}

function LoadError({ text, onRetry }) {
  return (
    <Box sx={{ px: 1, py: 2 }}>
      <Typography gutterBottom>{text}</Typography>
      <AppButton onClick={onRetry}>Retry</AppButton>
    </Box>
  )
}

function countLabel(highscores) {
  if (highscores.length === 0) return null
  return `${highscores.length} ${highscores.length === 1 ? 'score' : 'scores'}`
}
