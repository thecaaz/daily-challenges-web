import React from 'react'
import { Box, Paper, Tab, Tabs } from '@mui/material'
import { alpha } from '@mui/material/styles'
import MemberAvatarStack from './MemberAvatarStack'
import { surfaceRadius } from '../../styles/tokens'

const hiddenIndicator = { indicator: { sx: { display: 'none' } } }

const tabSx = {
  minHeight: 38,
  minWidth: 0,
  px: 2,
  py: 0.75,
  borderRadius: 999,
  '&.Mui-selected': { color: 'text.primary', bgcolor: theme => alpha(theme.palette.primary.main, 0.14) },
}

/**
 * The league's sections as pill tabs inside a card, with the members'
 * avatars on the right; `children` are the tab panels.
 */
export default function LeagueTabs({ tab, onChange, tabLabels, members, currentUserId, children }) {
  return (
    <Paper elevation={0} sx={{ borderRadius: surfaceRadius.card, p: { xs: 1.25, sm: 2 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, borderBottom: '1px solid', borderColor: 'divider', pb: 1.25 }}>
        <Tabs value={tab} onChange={(_, selectedTab) => onChange(selectedTab)} variant="scrollable" scrollButtons="auto" slotProps={hiddenIndicator} sx={{ minHeight: 0, minWidth: 0, flex: '1 1 auto' }}>
          {tabLabels.map(label => <Tab key={label} label={label} sx={tabSx} />)}
        </Tabs>
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          <MemberAvatarStack members={members} currentUserId={currentUserId} />
        </Box>
      </Box>
      {children}
    </Paper>
  )
}

/** The content of one tab, shown while it is selected. */
export function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 2, px: { xs: 0.25, sm: 0.5 } }}>{children}</Box> : null
}
