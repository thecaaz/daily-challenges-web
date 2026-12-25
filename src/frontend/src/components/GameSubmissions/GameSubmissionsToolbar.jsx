import React from 'react'
import { Box } from '@mui/material'
import CompareArrowsIcon from '@mui/icons-material/CompareArrows'
import AppButton from '../ui/AppButton'
import DatePickerButton from '../DatePickerButton'

/**
 * Day picker and compare toggle above a game's submissions.
 * `compare` is the result of `useCompareSelection`; the toggle only shows when `canOfferCompare`.
 */
export default function GameSubmissionsToolbar({ day, compare, canOfferCompare }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <DatePickerButton availableDates={day.availableDates} selectedDate={day.selectedDate} onChange={day.selectDate} />
      {canOfferCompare && <CompareToggleButton isComparing={compare.isComparing} onToggle={compare.toggleMode} />}
    </Box>
  )
}

function CompareToggleButton({ isComparing, onToggle }) {
  return (
    <AppButton onClick={onToggle} size="small" variant={isComparing ? 'contained' : 'outlined'} startIcon={<CompareArrowsIcon />}>
      {isComparing ? 'Cancel Compare' : 'Compare'}
    </AppButton>
  )
}
