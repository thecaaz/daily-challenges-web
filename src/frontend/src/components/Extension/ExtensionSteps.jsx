import React from 'react'
import { Box, Paper, Typography } from '@mui/material'
import { monoFont, surfaceRadius } from '../../styles/tokens'

const BALOO = "'Baloo 2', 'Poppins', sans-serif"

const gridSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2, m: 0, p: 0, listStyle: 'none' }
const stepSx = { p: 2.5, borderRadius: surfaceRadius.tile, height: '100%' }
const numberSx = { width: 36, height: 36, display: 'grid', placeItems: 'center', borderRadius: surfaceRadius.item, mb: 1.5, fontFamily: monoFont, fontWeight: 700, fontSize: 16, bgcolor: 'primary.light', color: 'primary.dark' }
const titleSx = { fontFamily: BALOO, fontWeight: 700, fontSize: 19, lineHeight: 1.2, mb: 0.5 }

/** Numbered cards, one per `{ title, text }` step. */
export default function ExtensionSteps({ steps }) {
  return (
    <Box component="ol" sx={gridSx}>
      {steps.map((step, index) => (
        <Box component="li" key={step.title}>
          <Paper elevation={0} sx={stepSx}>
            <Box sx={numberSx} aria-hidden="true">{index + 1}</Box>
            <Typography component="h3" sx={titleSx}>{step.title}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>{step.text}</Typography>
          </Paper>
        </Box>
      ))}
    </Box>
  )
}
