import React from 'react'
import { Box, Typography } from '@mui/material'
import UserGameStatCard from './UserGameStatCard'
import { cardGridSx, plainListSx } from '../Friends/socialStyles'

export default function TopGamesList({ games = [] }) {
  if (!games || games.length === 0) return <Typography sx={{ color: 'text.secondary', px: 0.5, pb: 1 }}>No top games yet.</Typography>

  return (
    <Box component="ul" aria-label="Top games" sx={{ ...plainListSx, ...cardGridSx(230) }}>
      {games.map(game => (
        <Box component="li" key={game.gameId} sx={{ minWidth: 0 }}>
          <UserGameStatCard game={game} />
        </Box>
      ))}
    </Box>
  )
}
