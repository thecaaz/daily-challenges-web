import React from 'react'
import { Box, Typography } from '@mui/material'
import SportsEsportsIcon from '@mui/icons-material/SportsEsports'
import { brandIcon, brandTileBackground } from '../../styles/tokens'

const brandTileSx = { width: 56, height: 56, mx: 'auto', mb: 2, display: 'grid', placeItems: 'center', borderRadius: '18px', bgcolor: brandTileBackground, color: brandIcon.color, boxShadow: brandIcon.shadow, '& svg': { fontSize: 30 } }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 32, sm: 38 }, letterSpacing: '-0.02em', lineHeight: 1.05 }

/** The app's brand tile (lifted off the dark card in dark mode) above the page title (the h1) and an optional subtitle. */
export default function AuthHeading({ title, subtitle }) {
  return (
    <Box sx={{ textAlign: 'center', mb: 3 }}>
      <Box sx={brandTileSx} aria-hidden="true"><SportsEsportsIcon /></Box>
      <Typography component="h1" sx={titleSx}>{title}</Typography>
      {subtitle && <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>{subtitle}</Typography>}
    </Box>
  )
}
