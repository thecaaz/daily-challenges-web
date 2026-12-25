import React from 'react'
import { Box, Link as MuiLink, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { describeRecord, describeRun, formatRecord } from '../../utils/headToHeadText'
import { surfaceRadius } from '../../styles/tokens'
import { bigNumberSx, plainListSx } from '../Friends/socialStyles'

const LOWEST_RANKING_MODE = 'lowest'

const rowSx = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: 1.5,
  px: 1,
  py: 0.75,
  borderRadius: surfaceRadius.item,
  '&:hover': { bgcolor: 'action.hover' },
  '& + &': { borderTop: '1px solid', borderColor: 'divider' },
}

/** One line per game the two users met in: its W–L and current run, most meetings first. */
export default function HeadToHeadGameList({ games = [], viewerId }) {
  if (games.length === 0) return null

  return (
    <Box component="ul" aria-label="Head-to-head by game" sx={plainListSx}>
      {games.map(game => (
        <HeadToHeadGameRow key={game.gameId} game={game} viewerId={viewerId} />
      ))}
    </Box>
  )
}

function HeadToHeadGameRow({ game, viewerId }) {
  const { gameId, gameName, rankingMode, record, currentRun } = game
  const isLowestWins = rankingMode === LOWEST_RANKING_MODE

  return (
    <Box component="li" sx={rowSx}>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
          <MuiLink component={Link} to={`/games/${gameId}`} underline="hover" color="inherit" sx={{ fontWeight: 600, fontSize: 14 }}>{gameName}</MuiLink>
          {isLowestWins && <Typography component="span" variant="caption" sx={{ color: 'text.secondary' }}>lowest score wins</Typography>}
        </Box>
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>{describeRun(currentRun, viewerId)}</Typography>
      </Box>
      <Typography sx={{ ...bigNumberSx, fontSize: 20 }} aria-label={describeRecord(record)}>
        {formatRecord(record)}
      </Typography>
    </Box>
  )
}
