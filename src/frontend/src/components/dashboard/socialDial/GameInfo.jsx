import React from 'react'
import { Box, Chip, Tooltip, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import ScheduleIcon from '@mui/icons-material/Schedule'
import PeopleIcon from '@mui/icons-material/People'
import ExtensionIcon from '@mui/icons-material/Extension'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import GamePlate from '../../ui/GamePlate'
import FavoriteButton from '../../ui/FavoriteButton'
import PlayButton from '../../ui/PlayButton'
import useAdapter from '../../../hooks/useAdapter'
import useNow from '../../../hooks/useNow'
import { countPlayers, describeRankingMode, describeStanding } from '../../../utils/dayTable'
import { formatClock, formatHms, msUntilReset } from '../../../utils/scoringWindow'

const SECOND_MS = 1000
const URGENT_MS = 3 * 60 * 60 * 1000
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 22, sm: 28 }, lineHeight: 1.1 }

/** Name, standing, rule, reset countdown, player count, favourite and play button of the dial's game. */
export default function GameInfo({ game, window, table }) {
  const adapter = useAdapter(game.url)
  const friendCount = table.rows.filter(row => row.isFriend).length

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        <GamePlate game={game} width={{ xs: 96, sm: 120 }} height={{ xs: 36, sm: 44 }} radius={1.5} padding={0.75} />
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Typography component="h2" sx={titleSx} noWrap>
              <Box component={Link} to={`/games/${game.id}`} sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                {game.name}
              </Box>
            </Typography>
            {adapter && <Tooltip title="Playable in the app via the extension"><ExtensionIcon sx={{ fontSize: 18, color: 'primary.main' }} /></Tooltip>}
            {game.hasSubmittedForLatest && <Tooltip title="Already submitted today"><CheckCircleIcon sx={{ fontSize: 18, color: 'success.main' }} /></Tooltip>}
          </Box>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>{describeStanding(table)}</Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
        <Chip size="small" icon={<EmojiEventsIcon />} label={describeRankingMode(game.rankingMode)} />
        <ResetChip window={window} hasPlayed={game.hasSubmittedForLatest} />
        <Chip size="small" icon={<PeopleIcon />} label={`${countPlayers(table.rows.length)} · ${friendCount} ${friendCount === 1 ? 'friend' : 'friends'}`} />
        <Box sx={{ flex: 1 }} />
        <FavoriteButton game={game} activeIconSx={{ color: 'warning.main' }} inactiveIconSx={{ color: 'text.secondary' }} />
        <PlayButton game={game} adapter={adapter}>{game.hasSubmittedForLatest ? 'Play again' : 'Play'}</PlayButton>
      </Box>
    </Box>
  )
}

function ResetChip({ window, hasPlayed }) {
  const now = useNow(SECOND_MS)
  const left = msUntilReset(window, now)
  const isUrgent = !hasPlayed && left < URGENT_MS

  return (
    <Chip
      size="small"
      icon={<ScheduleIcon />}
      color={isUrgent ? 'primary' : 'default'}
      label={`Resets ${formatClock(window.end)} · ${formatHms(left)}`}
      sx={{ fontVariantNumeric: 'tabular-nums' }}
    />
  )
}
