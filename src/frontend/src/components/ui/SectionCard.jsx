import React, { useId } from 'react'
import { Paper, Box, Typography, List } from '@mui/material'
import { monoFont } from '../../styles/tokens'

const BRACKET_SIZE = 12

/** A console panel: hairline border with gold corner brackets top-left and bottom-right. */
export const consolePanelSx = {
  position: 'relative',
  borderRadius: 0,
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
  p: { xs: '12px 10px', sm: '14px' },
  minWidth: 0,
  '&::before, &::after': {
    content: '""',
    position: 'absolute',
    width: BRACKET_SIZE,
    height: BRACKET_SIZE,
    border: '2px solid',
    borderColor: 'secondary.dark',
    pointerEvents: 'none',
  },
  '&::before': { top: -2, left: -2, borderRight: 0, borderBottom: 0 },
  '&::after': { bottom: -2, right: -2, borderLeft: 0, borderTop: 0 },
}

const headerSx = theme => ({
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: 1,
  m: { xs: '-12px -10px 10px', sm: '-14px -14px 12px' },
  px: { xs: 1.25, sm: 1.75 },
  py: 1.1,
  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,209,102,0.06)' : 'rgba(15,42,92,0.05)',
  borderBottom: '1px solid',
  borderColor: 'divider',
})

export const consoleTitleSx = { fontFamily: monoFont, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', lineHeight: 1.4 }
const asideSx = { fontFamily: monoFont, fontSize: 11, color: 'text.secondary', textAlign: 'right' }

/**
 * A titled console panel used across the app: a header strip with the
 * optional `index` ("01"), the title, and a subtitle or `action` on the
 * right; then either its list `children` or `emptyText`. With `isList`
 * false the children are rendered as they are instead of inside a list.
 */
export default function SectionCard({ title, index, subtitle, action, children, empty, emptyText = 'Nothing here yet.', isList = true, sx }) {
  const titleId = useId()

  return (
    <Paper component="section" aria-labelledby={titleId} elevation={0} sx={{ ...consolePanelSx, height: '100%', ...sx }}>
      <Box sx={headerSx}>
        <Typography id={titleId} component="h2" sx={consoleTitleSx}>
          {index && <Box component="span" aria-hidden="true" sx={{ color: 'text.secondary', mr: 1 }}>{index}</Box>}
          {title}
        </Typography>
        {action ?? (subtitle && <Typography component="span" sx={asideSx}>{subtitle}</Typography>)}
      </Box>
      <SectionBody empty={empty} emptyText={emptyText} isList={isList}>{children}</SectionBody>
    </Paper>
  )
}

function SectionBody({ empty, emptyText, isList, children }) {
  if (empty) return <Typography variant="body2" sx={{ color: 'text.secondary', px: 0.5, py: 1 }}>{emptyText}</Typography>
  if (!isList) return children
  return <List dense disablePadding>{children}</List>
}
