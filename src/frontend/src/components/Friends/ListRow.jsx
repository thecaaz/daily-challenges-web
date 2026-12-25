import React from 'react'
import { Box, Typography } from '@mui/material'
import { surfaceRadius } from '../../styles/tokens'
import { plainListSx } from './socialStyles'

const rowSx = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  columnGap: 1.25,
  rowGap: 0.75,
  p: 0.75,
  minHeight: 52,
  borderRadius: surfaceRadius.item,
  '&:hover': { bgcolor: 'action.hover' },
  '& + &': { borderTop: '1px solid', borderColor: 'divider' },
}

const titleSx = { fontWeight: 600, '& a:hover': { textDecoration: 'underline' } }

/** A plain list of `ListRow`s, separated by hairlines. */
export function RowList({ label, children }) {
  return <Box component="ul" aria-label={label} sx={plainListSx}>{children}</Box>
}

/**
 * One row of a social list: a `leading` avatar or icon, the `title` with an
 * optional `secondary` line below, and actions (`children`) on the right that
 * wrap below the text on narrow screens.
 */
export default function ListRow({ leading, title, secondary, children }) {
  return (
    <Box component="li" sx={rowSx}>
      {leading}
      <Box sx={{ flex: '1 1 140px', minWidth: 0 }}>
        <Typography variant="body2" component="div" noWrap sx={titleSx}>{title}</Typography>
        {secondary && (
          <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mt: 0.25 }}>{secondary}</Typography>
        )}
      </Box>
      {children && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>{children}</Box>}
    </Box>
  )
}
