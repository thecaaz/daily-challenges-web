import React from 'react'
import { ToggleButton, ToggleButtonGroup } from '@mui/material'

const PERIOD_DAY_OPTIONS = [7, 14, 30]

const segmentedSx = {
  p: 0.5,
  gap: 0.5,
  borderRadius: 999,
  bgcolor: 'action.hover',
  '& .MuiToggleButtonGroup-grouped': {
    border: 0,
    borderRadius: '999px !important',
    m: 0,
    px: 1.5,
    py: 0.25,
    fontWeight: 600,
    textTransform: 'none',
    color: 'text.secondary',
  },
  '& .MuiToggleButtonGroup-grouped.Mui-selected': { color: 'text.primary', bgcolor: 'background.paper', boxShadow: theme => `0 1px 3px ${theme.palette.divider}` },
}

/** A pill-shaped segmented control for the 7/14/30-day period of the league's games. */
export default function PeriodToggle({ days, onChange }) {
  const handleChange = (_, selectedDays) => {
    if (selectedDays != null) onChange(selectedDays)
  }

  return (
    <ToggleButtonGroup size="small" value={days} exclusive onChange={handleChange} aria-label="Period" sx={segmentedSx}>
      {PERIOD_DAY_OPTIONS.map(option => (
        <ToggleButton key={option} value={option}>{option}d</ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}
