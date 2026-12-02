import React from 'react'
import { Box, Tab, Tabs, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import GamePlate from '../../ui/GamePlate'
import ProgressRing from './ProgressRing'
import { formatTimeLeft, msUntilReset, scoringWindowOf } from '../../../utils/scoringWindow'
import { dashboardRadius } from '../../../styles/tokens'

const hiddenIndicator = { indicator: { sx: { display: 'none' } } }

const tabSx = color => ({
  minHeight: 52,
  minWidth: 0,
  p: '6px 12px 6px 6px',
  mr: 1,
  borderRadius: dashboardRadius.tab,
  border: '1.5px solid',
  borderColor: 'divider',
  textTransform: 'none',
  color: 'text.primary',
  alignItems: 'stretch',
  '&.Mui-selected': {
    color: 'text.primary',
    borderColor: color,
    bgcolor: 'action.hover',
    boxShadow: `0 0 0 3px ${alpha(color, 0.22)}`,
  },
})

/**
 * One tab per game on the dial. Each tab is a small progress ring (time left,
 * or a check once played), the game's image, and the viewer's rank or the time left.
 *
 * @param {{ games: object[], selectedId: number, onSelect: (gameId: number) => void,
 *   rankByGameId: Map<number, object>, colorOf: (game) => string, now: Date }} props
 */
export default function GameTabs({ games, selectedId, onSelect, rankByGameId, colorOf, now }) {
  return (
    <Tabs
      value={selectedId}
      onChange={(_, gameId) => onSelect(gameId)}
      variant="scrollable"
      scrollButtons="auto"
      aria-label="Games on the dial"
      slotProps={hiddenIndicator}
      sx={{ px: { xs: 1.5, sm: 2 }, pt: 2, minHeight: 0, '& .MuiTabs-flexContainer': { py: 0.5 } }}
    >
      {games.map(game => (
        <Tab
          key={game.id}
          value={game.id}
          id={`dial-tab-${game.id}`}
          aria-controls="dial-panel"
          aria-label={tabLabel(game, rankByGameId.get(game.id), now)}
          disableRipple
          sx={tabSx(colorOf(game))}
          label={<TabContent game={game} rank={rankByGameId.get(game.id)} color={colorOf(game)} now={now} />}
        />
      ))}
    </Tabs>
  )
}

function TabContent({ game, rank, color, now }) {
  const window = scoringWindowOf(game)
  const left = msUntilReset(window, now)
  const hasPlayed = game.hasSubmittedForLatest
  const fractionLeft = left / (window.end - window.start)

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }} aria-hidden="true">
      <ProgressRing fraction={hasPlayed ? 1 : fractionLeft} isDone={hasPlayed} color={color} />
      <Box sx={{ textAlign: 'left' }}>
        <GamePlate game={game} width={78} height={30} />
        <Typography component="span" variant="caption" sx={{ display: 'block', color: 'text.secondary', whiteSpace: 'nowrap', lineHeight: 1.4 }}>
          <TabCaption hasPlayed={hasPlayed} rank={rank} left={left} />
        </Typography>
      </Box>
    </Box>
  )
}

function TabCaption({ hasPlayed, rank, left }) {
  if (hasPlayed && rank) {
    return <><Box component="b" sx={{ color: 'text.primary' }}>#{rank.rank}</Box> / {rank.totalSubmissions} · played</>
  }
  if (hasPlayed) return 'played'
  return `${formatTimeLeft(left)} left`
}

function tabLabel(game, rank, now) {
  if (game.hasSubmittedForLatest && rank) return `${game.name}, played, rank ${rank.rank} of ${rank.totalSubmissions}`
  if (game.hasSubmittedForLatest) return `${game.name}, played`
  return `${game.name}, ${formatTimeLeft(msUntilReset(scoringWindowOf(game), now))} left`
}
