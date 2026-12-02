import React from 'react'
import { Paper, Box, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { dashboardRadius } from '../../styles/tokens'

const iconTileSx = color => theme => ({
  width: 40,
  height: 40,
  borderRadius: dashboardRadius.item,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  color: theme.palette[color].main,
  bgcolor: alpha(theme.palette[color].main, 0.16),
})

export default function StatCard({ icon, label, value, color = 'primary' }) {
  return (
    <Paper
      elevation={0}
      sx={{ px: 2, py: 1.75, borderRadius: dashboardRadius.tile, display: 'flex', alignItems: 'center', gap: 1.5, border: '1px solid', borderColor: 'divider', minWidth: 0 }}
    >
      <Box sx={iconTileSx(color)}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: { xs: 22, sm: 26 }, lineHeight: 1 }}>{value}</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{label}</Typography>
      </Box>
    </Paper>
  )
}
