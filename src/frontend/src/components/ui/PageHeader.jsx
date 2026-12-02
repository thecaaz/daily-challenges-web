import React from 'react'
import { Box, Typography } from '@mui/material'

const titleSx = {
  fontFamily: "'Baloo 2', 'Poppins', sans-serif",
  fontWeight: 800,
  fontSize: { xs: 32, sm: 40 },
  letterSpacing: '-0.02em',
  lineHeight: 1.05,
  overflowWrap: 'anywhere',
}

/**
 * The top of a page: a small uppercase `eyebrow` (e.g. a date or a section
 * name), the page title as its h1, an optional `subtitle` line, and
 * `actions` aligned to the right (they wrap below on phones).
 */
export default function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <Box component="header" sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
      <Box sx={{ minWidth: 0 }}>
        {eyebrow && (
          <Typography variant="overline" component="p" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>{eyebrow}</Typography>
        )}
        <Typography component="h1" sx={titleSx}>{title}</Typography>
        {subtitle && <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>{subtitle}</Typography>}
      </Box>
      {actions && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
    </Box>
  )
}
