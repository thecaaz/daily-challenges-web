import React from 'react'
import { TextField } from '@mui/material'

/** Whether a higher or a lower score wins, as a native select. */
export default function RankingModeSelect({ value, onChange }) {
  return (
    <TextField
      select
      label="Ranking mode"
      value={value}
      onChange={e => onChange(e.target.value)}
      slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
    >
      <option value="highest">Highest (higher score wins)</option>
      <option value="lowest">Lowest (lower score wins)</option>
    </TextField>
  )
}
