import React from 'react'
import { Box, Typography } from '@mui/material'
import StarBorderIcon from '@mui/icons-material/StarBorder'
import AppButton from '../ui/AppButton'
import { displayFont } from '../../styles/tokens'

const STEPS = ['Star the games you like.', 'Play them any time before their planet reaches the gate.', 'Submit your score to see how everyone else did.']

/** What a player without favourites sees instead of the queue: how the daily mission works and where to pick games. */
export default function NoFavorites() {
  return (
    <Box>
      <Typography component="h3" sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: 24, lineHeight: 1.1, mb: 1 }}>Plan your mission</Typography>
      <Box component="ol" sx={{ m: 0, mb: 2, pl: 2.5, fontSize: 14, color: 'text.secondary', '& li + li': { mt: 0.5 } }}>
        {STEPS.map(step => <li key={step}>{step}</li>)}
      </Box>
      <AppButton to="/games" startIcon={<StarBorderIcon />} fullWidth>Choose your games</AppButton>
    </Box>
  )
}
