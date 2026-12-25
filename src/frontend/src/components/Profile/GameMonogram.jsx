import React from 'react'
import { Box } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'
import { gameAccentColor, surfaceRadius } from '../../styles/tokens'
import { HEADING_FONT } from '../Friends/socialStyles'

const SIZE = 40

function initialsOfGame(name) {
  return (name || '?').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2)
}

/**
 * A game's initials on a tint of its accent colour, for lists whose data has
 * no game image (the profile's top games).
 */
export default function GameMonogram({ gameId, name }) {
  const theme = useTheme()
  const accent = gameAccentColor(gameId, theme.palette.mode)
  const readableAccent = `color-mix(in srgb, ${accent} 55%, ${theme.palette.text.primary})`

  return (
    <Box
      aria-hidden="true"
      sx={{ width: SIZE, height: SIZE, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: surfaceRadius.item, color: readableAccent, bgcolor: alpha(accent, 0.16), fontFamily: HEADING_FONT, fontWeight: 800, fontSize: 17 }}
    >
      {initialsOfGame(name)}
    </Box>
  )
}
