import React, { useMemo, useState } from 'react'
import { Box, Paper, Skeleton, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { Link } from 'react-router-dom'
import GameTabs from './GameTabs'
import DialFace from './DialFace'
import DialCenter from './DialCenter'
import GameInfo from './GameInfo'
import DayTable from './DayTable'
import HeadToHeadCard from './HeadToHeadCard'
import useNow from '../../../hooks/useNow'
import useScoringDayTable from '../../../hooks/useScoringDayTable'
import { defaultDialGame } from '../../../utils/dialGames'
import { scoringWindowOf } from '../../../utils/scoringWindow'
import { gameAccentColor, dashboardRadius } from '../../../styles/tokens'

const MINUTE_MS = 60 * 1000
export const dialCardSx = { borderRadius: dashboardRadius.card, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }

const panelSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'minmax(280px, 430px) minmax(0, 1fr)' },
  gap: { xs: 2, md: 3 },
  alignItems: 'start',
  p: { xs: '8px 12px 16px', sm: '8px 20px 20px' },
}

/**
 * The social dial: a tab per game, that game's 24-hour ring with everyone
 * placed at the time they played, today's table and a head-to-head card.
 *
 * @param {{ games: object[], viewerId: number, friends: object[], ranks: object[] }} props
 *   `games` are the dial's games (selectDialGames), `ranks` the dashboard's userTodayRanks.
 */
export default function SocialDialCard({ games, viewerId, friends, ranks }) {
  const theme = useTheme()
  const [selectedId, setSelectedId] = useState(null)
  const game = games.find(candidate => candidate.id === selectedId) ?? defaultDialGame(games)
  const now = useNow(MINUTE_MS)
  const friendIds = useMemo(() => new Set(friends.map(friend => friend.userId)), [friends])
  const rankByGameId = useMemo(() => new Map(ranks.map(rank => [rank.gameId, rank])), [ranks])
  const { table, scoresHidden, loading } = useScoringDayTable(game, { viewerId, friendIds })
  const colorOf = dialGame => gameAccentColor(dialGame.id, theme.palette.mode)

  if (!game) return <NoDialGames />
  const window = scoringWindowOf(game)

  return (
    <Paper elevation={0} component="section" aria-label="Social dial" sx={dialCardSx}>
      <GameTabs games={games} selectedId={game.id} onSelect={setSelectedId} rankByGameId={rankByGameId} colorOf={colorOf} now={now} />
      <Box id="dial-panel" role="tabpanel" aria-labelledby={`dial-tab-${game.id}`} sx={panelSx}>
        <Box sx={{ position: 'relative', aspectRatio: '1', width: '100%', maxWidth: 430, mx: 'auto' }}>
          <DialFace game={game} window={window} table={table} color={colorOf(game)} now={now} />
          <DialCenter game={game} table={table} />
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, pt: { md: 1 } }}>
          <GameInfo game={game} window={window} table={table} />
          {loading
            ? <Skeleton variant="rounded" height={220} />
            : <DayTable game={game} window={window} table={table} scoresHidden={scoresHidden} now={now} />}
          <HeadToHeadCard key={game.id} viewerId={viewerId} friends={friends} game={game} table={table} />
        </Box>
      </Box>
    </Paper>
  )
}

function NoDialGames() {
  return (
    <Paper elevation={0} component="section" aria-label="Social dial" sx={{ ...dialCardSx, p: 4, textAlign: 'center' }}>
      <Typography sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 22 }}>No races today yet</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
        Favourite a game, or play one, to see who is ahead today.{' '}
        <Box component={Link} to="/games" sx={{ color: 'primary.main', fontWeight: 600 }}>Browse games</Box>
      </Typography>
    </Paper>
  )
}
