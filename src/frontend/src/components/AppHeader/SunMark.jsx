import React from 'react'
import { Box } from '@mui/material'

const markSx = size => ({
  width: size,
  height: size,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  borderRadius: '50%',
  border: `${Math.max(2, Math.round(size / 17))}px solid`,
  borderColor: 'secondary.main',
  '& i': { width: size * 0.41, height: size * 0.41, borderRadius: '50%', bgcolor: 'secondary.main', boxShadow: theme => `0 0 ${size / 3}px ${theme.palette.secondary.main}` },
})

/** The Mission Control mark: a gold ring around a glowing sun. Decorative. */
export default function SunMark({ size = 34, sx }) {
  return <Box sx={{ ...markSx(size), ...sx }} aria-hidden="true"><i /></Box>
}
