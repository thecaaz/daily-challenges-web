import React from 'react'
import { Paper } from '@mui/material'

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

/** The frame of every bigger block in the app. Use SectionCard when it has a title of its own. */
export default function ConsolePanel({ sx, children, ...paperProps }) {
  return <Paper elevation={0} {...paperProps} sx={{ ...consolePanelSx, ...sx }}>{children}</Paper>
}
