import React from 'react'
import { Box, Typography } from '@mui/material'
import { surfaceRadius } from '../../styles/tokens'
import ConsolePanel from './ConsolePanel'
import useDocumentTitle from '../../hooks/useDocumentTitle'

const cardSx = { width: '100%', maxWidth: 480, p: { xs: 3, sm: 5 }, textAlign: 'center' }
const iconSx = { width: 64, height: 64, mx: 'auto', mb: 2, display: 'grid', placeItems: 'center', borderRadius: surfaceRadius.item, fontSize: 34, bgcolor: 'primary.light' }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 26, sm: 30 }, lineHeight: 1.15, overflowWrap: 'anywhere' }

const TRAILING_PERIOD = /\.$/

/**
 * A centred bordered card for a whole-page message (not found, an error):
 * an emoji tile, the title as the page's h1, optional `children` text and `action`.
 * `role` (e.g. 'alert') goes on the title.
 */
export default function CenteredMessageCard({ emoji, title, role, children, action }) {
  useDocumentTitle(title.replace(TRAILING_PERIOD, ''))

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: { xs: 3, sm: 6 } }}>
      <ConsolePanel sx={cardSx}>
        <Box sx={iconSx} aria-hidden="true">{emoji}</Box>
        <Typography component="h1" role={role} sx={titleSx}>{title}</Typography>
        {children && <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>{children}</Typography>}
        {action && <Box sx={{ mt: 3 }}>{action}</Box>}
      </ConsolePanel>
    </Box>
  )
}
