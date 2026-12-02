import React from 'react'
import { Typography } from '@mui/material'

const labelSx = { display: 'block', bgcolor: 'text.primary', color: 'background.default', px: 1.25, py: 0.75, borderRadius: '8px', fontSize: 12, fontWeight: 500, lineHeight: 1.3 }

/** Hover label for the content of a small Recharts chart's tooltip, matching the app's tooltips (ink on the page colour). */
export default function ChartTooltipLabel({ children }) {
  return <Typography variant="caption" sx={labelSx}>{children}</Typography>
}
