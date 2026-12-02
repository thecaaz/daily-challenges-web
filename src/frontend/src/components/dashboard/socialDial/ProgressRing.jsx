import React from 'react'
import { alpha, useTheme } from '@mui/material/styles'

const RADIUS = 13
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** A 32px ring filled to `fraction` (e.g. time left today), with a check once `isDone`. */
export default function ProgressRing({ fraction, isDone, color, size = 32 }) {
  const theme = useTheme()
  const filled = Math.max(0, Math.min(1, fraction)) * CIRCUMFERENCE

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="16" cy="16" r={RADIUS} fill="none" strokeWidth="5" stroke={alpha(theme.palette.text.primary, 0.08)} />
      <circle
        cx="16"
        cy="16"
        r={RADIUS}
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        stroke={isDone ? theme.palette.success.main : color}
        strokeDasharray={`${filled.toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`}
        transform="rotate(-90 16 16)"
      />
      {isDone && (
        <path d="M10.5 16.5l3.5 3.5 7-7.5" fill="none" stroke={theme.palette.success.main} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}
