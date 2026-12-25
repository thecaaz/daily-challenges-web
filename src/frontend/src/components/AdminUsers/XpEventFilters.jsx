import React from 'react'
import { Box, TextField, MenuItem } from '@mui/material'
import AppButton from '../ui/AppButton'

export const XP_EVENT_TYPES = [
  { value: 'submission', label: 'Submission' },
  { value: 'day_win', label: 'Day Win' },
  { value: 'admin_adjustment', label: 'Admin Adjustment' },
  { value: 'submission_revoked', label: 'Submission Revoked' },
]

const shrunkLabel = { shrink: true }
const filtersSx = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 1.5, '& .MuiTextField-root': { width: { xs: '100%', sm: 170 } } }

/** Date range and event type filters; `audit` is the state returned by useXpEventAudit. */
export default function XpEventFilters({ audit }) {
  const { filters, setFilter, apply, reset } = audit

  return (
    <Box sx={filtersSx}>
      <TextField label="From" type="date" size="small" value={filters.from} onChange={event => setFilter('from', event.target.value)} slotProps={{ inputLabel: shrunkLabel }} />
      <TextField label="To (inclusive)" type="date" size="small" value={filters.to} onChange={event => setFilter('to', event.target.value)} slotProps={{ inputLabel: shrunkLabel }} />
      <TextField select label="Event Type" size="small" value={filters.eventType} onChange={event => setFilter('eventType', event.target.value)}>
        <MenuItem value="">All</MenuItem>
        {XP_EVENT_TYPES.map(type => <MenuItem key={type.value} value={type.value}>{type.label}</MenuItem>)}
      </TextField>
      <AppButton size="small" onClick={apply}>Apply</AppButton>
      <AppButton size="small" variant="text" onClick={reset}>Reset</AppButton>
    </Box>
  )
}
