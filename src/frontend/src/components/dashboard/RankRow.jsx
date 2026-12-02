import React from 'react'
import { Typography } from '@mui/material'
import GameRow from './GameRow'
import RankMedal from '../ui/RankMedal'
import formatNumber from '../../utils/formatNumber'

const medalRingSx = { boxShadow: theme => `0 0 0 2px ${theme.palette.background.paper}` }

/**
 * One of the viewer's ranks today: the game row with a podium medal on its
 * image and "#2 / 7 · 46,210" below the name. `game` is the full game when
 * known (for the favourite and play buttons), else one is built from the rank.
 */
export default function RankRow({ rank, game }) {
  const rowGame = game ?? { id: rank.gameId, name: rank.gameName, imageUrl: rank.gameImageUrl, hasSubmittedForLatest: true }
  const caption = (
    <>
      <Typography component="b" variant="caption" sx={{ color: 'text.primary', fontWeight: 700 }}>
        #{rank.rank} / {rank.totalSubmissions}
      </Typography>
      {' · '}{formatNumber(rank.score)}
    </>
  )

  return <GameRow game={rowGame} caption={caption} plateBadge={<RankMedal rank={rank.rank} size={24} sx={medalRingSx} />} />
}
