import React from 'react'
import { TextField } from '@mui/material'
import { localToUtcHHmm } from '../../utils/resetTime'

/** A local-time reset time input that also shows the UTC time it is stored as. */
export default function ResetTimeInput({ label, value, onChange }) {
  const utcResetTime = localToUtcHHmm(value)

  return (
    <TextField
      type="time"
      label={label}
      value={value}
      onChange={e => onChange(e.target.value)}
      required
      helperText={utcResetTime ? `= ${utcResetTime} UTC` : ' '}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  )
}
