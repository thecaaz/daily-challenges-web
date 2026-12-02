import React from 'react'
import { Box, Skeleton } from '@mui/material'
import { statStripSx } from './DashboardStats'
import { dashboardLayoutSx, dashboardColumnSx } from './dashboardLayout'
import { dashboardRadius } from '../../styles/tokens'

/** Placeholder with the dashboard's layout while it loads. */
export default function DashboardSkeleton() {
  return (
    <Box>
      <Skeleton variant="text" width={200} height={56} sx={{ mb: 2 }} />
      <Box sx={statStripSx}>
        {[1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={72} />)}
      </Box>
      <Box sx={dashboardLayoutSx}>
        <Box sx={dashboardColumnSx}><DialSkeleton /></Box>
        <Box sx={dashboardColumnSx}>
          {[1, 2].map(i => <Skeleton key={i} variant="rounded" height={220} />)}
        </Box>
      </Box>
    </Box>
  )
}

export function DialSkeleton() {
  return <Skeleton variant="rounded" height={560} sx={{ borderRadius: dashboardRadius.card }} />
}
