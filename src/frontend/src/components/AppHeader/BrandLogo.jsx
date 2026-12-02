import React from 'react'
import { Link } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import SportsEsportsIcon from '@mui/icons-material/SportsEsports'
import { brandIcon, brandTileBackground } from '../../styles/tokens'

const logoLinkSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.5,
  textDecoration: 'none',
  color: 'inherit',
  flexShrink: 0,
  mr: { xs: 0, md: 2 },
}

/** Only the icon fits next to the account actions below `md`. */
const wordmarkSx = { display: { xs: 'none', md: 'block' } }

const logoIconSx = {
  width: 38,
  height: 38,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  borderRadius: '12px',
  background: brandTileBackground,
  color: brandIcon.color,
  boxShadow: brandIcon.shadow,
}

/** App icon, name and tagline, linking home. */
export default function BrandLogo() {
  return (
    <Box component={Link} to="/" aria-label="Daily Challenges home" sx={logoLinkSx}>
      <Box sx={logoIconSx} aria-hidden="true"><SportsEsportsIcon /></Box>
      <Box sx={wordmarkSx}>
        <Typography variant="subtitle1" sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 19, lineHeight: 1.05 }}>
          Daily Challenges
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1 }}>
          Play, compete, repeat
        </Typography>
      </Box>
    </Box>
  )
}
