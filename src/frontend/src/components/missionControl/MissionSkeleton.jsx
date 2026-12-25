import React from 'react'
import { Box, Skeleton } from '@mui/material'
import { area, missionGridSx } from './missionLayout'

/** Placeholder with the console's layout while the dashboard loads. */
export default function MissionSkeleton() {
  return (
    <Box aria-busy="true">
      <Skeleton variant="rectangular" height={64} sx={{ mb: 2 }} />
      <Box sx={missionGridSx}>
        {['board', 'map', 'launch', 'duel', 'crew'].map(name => (
          <Box key={name} sx={area(name)}><Skeleton variant="rectangular" height={name === 'map' ? 640 : 300} /></Box>
        ))}
      </Box>
    </Box>
  )
}
