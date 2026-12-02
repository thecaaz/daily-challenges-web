import React from 'react'
import { Box, Typography } from '@mui/material'
import SunMark from '../AppHeader/SunMark'

const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 32, sm: 38 }, letterSpacing: '-0.02em', lineHeight: 1.05 }

/** The app's sun mark above the page title (the h1) and an optional subtitle. */
export default function AuthHeading({ title, subtitle }) {
  return (
    <Box sx={{ textAlign: 'center', mb: 3 }}>
      <SunMark size={52} sx={{ mx: 'auto', mb: 2 }} />
      <Typography component="h1" sx={titleSx}>{title}</Typography>
      {subtitle && <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>{subtitle}</Typography>}
    </Box>
  )
}
