import React, { useState } from 'react'
import { Popover, Box, Typography } from '@mui/material'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import AppButton from './ui/AppButton'
import DateCalendar from './DateCalendar'

/** A pill showing the chosen scoring day ("All" for every day) that opens a calendar of the days with scores. */
export default function DatePickerButton({ availableDates = [], selectedDate = '', onChange }) {
  const [anchorEl, setAnchorEl] = useState(null)

  const handleOpen = (event) => setAnchorEl(event.currentTarget)
  const handleClose = () => setAnchorEl(null)

  const handleSelect = (value) => {
    onChange(value)
    handleClose()
  }

  return (
    <>
      <AppButton onClick={handleOpen} variant="outlined" size="small" startIcon={<CalendarMonthIcon />} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {selectedDate || 'All'}
      </AppButton>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 340, maxWidth: 'calc(100vw - 24px)', mt: 0.75 } } }}
      >
        <Box sx={{ px: 2, pt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="overline" component="p" sx={{ color: 'text.secondary', fontWeight: 700 }}>Day</Typography>
          {selectedDate ? (
            <AppButton variant="text" size="small" onClick={() => handleSelect('')}>
              All
            </AppButton>
          ) : null}
        </Box>

        <Box sx={{ px: 0.5, pb: 0.5 }}>
          <DateCalendar availableDates={availableDates} selectedDate={selectedDate} onChange={handleSelect} />
        </Box>
      </Popover>
    </>
  )
}
