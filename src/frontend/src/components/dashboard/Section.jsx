import React from 'react'
import { Paper, Box, Typography, List } from '@mui/material'
import { dashboardRadius } from '../../styles/tokens'

export const sectionTitleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 21, lineHeight: 1.2 }

/**
 * A dashboard card with a title, an optional subtitle or `action` on the
 * right, and either its list `children` or `emptyText`. With `isList` false
 * the children are rendered as they are instead of inside a list.
 */
export default function Section({ title, subtitle, action, children, empty, emptyText = 'Nothing here yet.', isList = true }) {
  const titleId = `section-${title.replace(/\W+/g, '-').toLowerCase()}`

  return (
    <Paper component="section" aria-labelledby={titleId} elevation={0} sx={{ borderRadius: dashboardRadius.card, border: '1px solid', borderColor: 'divider', p: { xs: '14px 10px 8px', sm: '18px 16px 12px' }, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, px: 0.5, pb: 1 }}>
        <Typography id={titleId} component="h2" sx={sectionTitleSx}>{title}</Typography>
        {action ?? (subtitle && <Typography variant="caption" sx={{ color: 'text.secondary' }}>{subtitle}</Typography>)}
      </Box>
      <SectionBody empty={empty} emptyText={emptyText} isList={isList}>{children}</SectionBody>
    </Paper>
  )
}

function SectionBody({ empty, emptyText, isList, children }) {
  if (empty) return <Typography variant="body2" sx={{ color: 'text.secondary', px: 1, py: 1.5 }}>{emptyText}</Typography>
  if (!isList) return children
  return <List dense disablePadding>{children}</List>
}
