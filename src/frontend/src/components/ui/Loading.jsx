import React from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'

export default function Loading() {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.25, p: 4 }}>
      <CircularProgress size={20} thickness={5} />
      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>Loading…</Typography>
    </Box>
  )
}
