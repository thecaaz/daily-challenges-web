import React from 'react'
import { Box, IconButton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'

const headerSx = { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, p: '20px 12px 8px 24px' }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 26, lineHeight: 1.05 }

/** App name and tagline at the top of the navigation drawer, with its close button. */
export default function NavDrawerHeader({ onClose }) {
  return (
    <Box sx={headerSx}>
      <Box sx={{ pt: 0.5 }}>
        <Typography component="h2" sx={titleSx}>Daily Challenges</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Play, compete, repeat</Typography>
      </Box>
      <IconButton aria-label="Close navigation" onClick={onClose} sx={{ width: 44, height: 44 }}>
        <CloseIcon />
      </IconButton>
    </Box>
  )
}
