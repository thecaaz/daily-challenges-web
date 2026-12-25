import React from 'react'
import { Box, Tab, Tabs } from '@mui/material'
import ConsolePanel from '../ui/ConsolePanel'
import MemberAvatarStack from './MemberAvatarStack'

const tabSx = { minHeight: 44, minWidth: 0, px: { xs: 1.25, sm: 2 } }

/**
 * The league's sections as tabs on a console panel, with the members'
 * avatars on the right; `children` are the tab panels.
 */
export default function LeagueTabs({ tab, onChange, tabLabels, members, currentUserId, children }) {
  return (
    <ConsolePanel sx={{ p: { xs: 1.25, sm: 2 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, selectedTab) => onChange(selectedTab)} variant="scrollable" scrollButtons="auto" sx={{ minHeight: 0, minWidth: 0, flex: '1 1 auto' }}>
          {tabLabels.map(label => <Tab key={label} label={label} sx={tabSx} />)}
        </Tabs>
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          <MemberAvatarStack members={members} currentUserId={currentUserId} />
        </Box>
      </Box>
      {children}
    </ConsolePanel>
  )
}

/** The content of one tab, shown while it is selected. */
export function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 2, px: { xs: 0.25, sm: 0.5 } }}>{children}</Box> : null
}
