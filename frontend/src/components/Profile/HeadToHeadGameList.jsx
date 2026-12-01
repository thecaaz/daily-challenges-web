import React from 'react'
import { Box, Link as MuiLink, List, ListItem, ListItemText, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { describeRecord, describeRun, formatRecord } from '../../utils/headToHeadText'

const LOWEST_RANKING_MODE = 'lowest'

/** One line per game the two users met in: its W–L and current run, most meetings first. */
export default function HeadToHeadGameList({ games = [], viewerId }) {
  if (games.length === 0) return null

  return (
    <List dense disablePadding aria-label="Head-to-head by game" sx={{ mt: 1 }}>
      {games.map(game => (
        <HeadToHeadGameRow key={game.gameId} game={game} viewerId={viewerId} />
      ))}
    </List>
  )
}

function HeadToHeadGameRow({ game, viewerId }) {
  const { gameId, gameName, rankingMode, record, currentRun } = game
  const isLowestWins = rankingMode === LOWEST_RANKING_MODE

  return (
    <ListItem disableGutters divider>
      <ListItemText
        primary={(
          <Box component="span" sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
            <MuiLink component={Link} to={`/games/${gameId}`} underline="hover">{gameName}</MuiLink>
            {isLowestWins && <Typography component="span" variant="caption" sx={{ color: 'text.secondary' }}>lowest score wins</Typography>}
          </Box>
        )}
        secondary={describeRun(currentRun, viewerId)}
      />
      <Typography variant="body2" sx={{ fontWeight: 700, ml: 2 }} aria-label={describeRecord(record)}>
        {formatRecord(record)}
      </Typography>
    </ListItem>
  )
}
