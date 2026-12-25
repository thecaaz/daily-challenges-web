import React from 'react'
import { Box, Link as MuiLink, Paper, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import timeAgo from '../../utils/timeAgo'
import formatNumber from '../../utils/formatNumber'
import ScoreSparkline from './ScoreSparkline'
import GameMonogram from './GameMonogram'
import { surfaceRadius } from '../../styles/tokens'
import { bigNumberSx, cardHeadingSx } from '../Friends/socialStyles'

/** One of a player's top games: plays, best score (linked to its submission), last play and the score trend. */
export default function UserGameStatCard({ game }) {
  const { gameId, highestScore, bestSubmissionId, lastPlayed, scoreHistory, rankingMode } = game
  const name = game.name ?? 'Game'
  const plays = game.plays ?? 0
  const hasHistory = scoreHistory && scoreHistory.length > 0

  return (
    <Paper elevation={0} sx={{ p: 1.75, height: '100%', borderRadius: surfaceRadius.tile, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <GameMonogram gameId={gameId} name={name} />
        <Box sx={{ minWidth: 0 }}>
          <MuiLink component={Link} to={`/games/${gameId}`} underline="hover" color="inherit" sx={{ ...cardHeadingSx, display: 'block' }} noWrap>
            {name}
          </MuiLink>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>Plays: {formatNumber(plays)}</Typography>
        </Box>
      </Box>
      <Box>
        <Typography component="p" sx={{ ...bigNumberSx, fontSize: 26 }}>
          <BestScore highestScore={highestScore} bestSubmissionId={bestSubmissionId} />
        </Typography>
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>
          Best score{lastPlayed ? ` · last played ${timeAgo(lastPlayed)}` : ''}
        </Typography>
      </Box>
      {hasHistory && <ScoreSparkline history={scoreHistory} rankingMode={rankingMode} />}
    </Paper>
  )
}

/** The best score, linked to its submission when known; a dash without one. */
function BestScore({ highestScore, bestSubmissionId }) {
  if (highestScore == null) return '—'
  if (bestSubmissionId == null) return formatNumber(highestScore)
  return (
    <MuiLink component={Link} to={`/submission/${bestSubmissionId}`} underline="hover" color="inherit">{formatNumber(highestScore)}</MuiLink>
  )
}
