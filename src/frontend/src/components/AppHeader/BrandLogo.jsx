import React from 'react'
import { Link } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import SunMark from './SunMark'
import { monoFont } from '../../styles/tokens'

const logoLinkSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.25,
  minHeight: 44,
  textDecoration: 'none',
  color: 'inherit',
  flexShrink: 0,
  mr: { xs: 0, md: 1 },
}

/** Only the mark fits next to the account actions below `md`. */
const wordmarkSx = { display: { xs: 'none', md: 'block' } }

/** The sun mark, app name and "Mission Control" tagline, linking home. */
export default function BrandLogo() {
  return (
    <Box component={Link} to="/" aria-label="Daily Challenges home" sx={logoLinkSx}>
      <SunMark />
      <Box sx={wordmarkSx}>
        <Typography sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 20, lineHeight: 1 }}>
          Daily Challenges
        </Typography>
        <Typography component="span" sx={{ display: 'block', fontFamily: monoFont, fontSize: 10, letterSpacing: '0.2em', color: 'text.secondary', lineHeight: 1.6 }}>
          MISSION CONTROL
        </Typography>
      </Box>
    </Box>
  )
}
