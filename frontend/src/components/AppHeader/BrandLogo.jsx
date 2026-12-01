import React from 'react'
import { Link } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import { brandIcon } from '../../styles/tokens'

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
  fontSize: '1.6rem',
  lineHeight: 1,
  borderRadius: '10px',
  p: '6px',
  background: brandIcon.background,
  boxShadow: brandIcon.shadow,
}

/** App icon, name and tagline, linking home. */
export default function BrandLogo() {
  return (
    <Box component={Link} to="/" aria-label="Daily Challenges home" sx={logoLinkSx}>
      <Box sx={logoIconSx} aria-hidden="true">🎮</Box>
      <Box sx={wordmarkSx}>
        <Typography variant="subtitle1" sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, lineHeight: 1.1 }}>
          Daily Challenges
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1 }}>
          Play, compete, repeat
        </Typography>
      </Box>
    </Box>
  )
}
