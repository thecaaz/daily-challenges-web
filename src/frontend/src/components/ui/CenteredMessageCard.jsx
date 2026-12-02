import React from 'react'
import { Box, Paper, Typography } from '@mui/material'
import { surfaceRadius } from '../../styles/tokens'

const cardSx = { width: '100%', maxWidth: 480, p: { xs: 3, sm: 5 }, textAlign: 'center', borderRadius: surfaceRadius.card }
const iconSx = { width: 64, height: 64, mx: 'auto', mb: 2, display: 'grid', placeItems: 'center', borderRadius: '20px', fontSize: 34, bgcolor: 'primary.light' }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 26, sm: 30 }, lineHeight: 1.15, overflowWrap: 'anywhere' }

/**
 * A centred bordered card for a whole-page message (not found, an error):
 * an emoji tile, the title as the page's h1, optional `children` text and `action`.
 * `role` (e.g. 'alert') goes on the title.
 */
export default function CenteredMessageCard({ emoji, title, role, children, action }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: { xs: 3, sm: 6 } }}>
      <Paper elevation={0} sx={cardSx}>
        <Box sx={iconSx} aria-hidden="true">{emoji}</Box>
        <Typography component="h1" role={role} sx={titleSx}>{title}</Typography>
        {children && <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>{children}</Typography>}
        {action && <Box sx={{ mt: 3 }}>{action}</Box>}
      </Paper>
    </Box>
  )
}
