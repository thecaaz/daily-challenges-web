import React from 'react'
import { Box, DialogTitle, IconButton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'

const headerSx = { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, p: '20px 12px 8px 24px' }
const titleSx = { p: 0, fontSize: { xs: 22, sm: 26 }, overflowWrap: 'anywhere' }

/**
 * The top of a dialog: its title (the dialog's accessible name), an optional
 * muted `subtitle` line and a round close button labelled `closeLabel`.
 */
export default function DialogHeader({ title, subtitle, onClose, closeLabel = 'Close' }) {
  return (
    <Box sx={headerSx}>
      <Box sx={{ minWidth: 0, pt: 0.5 }}>
        <DialogTitle sx={titleSx}>{title}</DialogTitle>
        {subtitle && <Typography variant="body2" component="div" sx={{ color: 'text.secondary', mt: 0.5 }}>{subtitle}</Typography>}
      </Box>
      <IconButton aria-label={closeLabel} onClick={onClose} sx={{ width: 44, height: 44, flexShrink: 0 }}>
        <CloseIcon />
      </IconButton>
    </Box>
  )
}
