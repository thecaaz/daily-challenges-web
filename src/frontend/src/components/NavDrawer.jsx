import React, { Suspense, lazy, useState } from 'react'
import { Drawer, Box, List } from '@mui/material'
import NavDrawerItem from './NavDrawerItem'
import NavDrawerHeader from './NavDrawerHeader'
import NavDrawerFooter from './NavDrawerFooter'
import { getNavItems } from './navItems'

/** The changelog renders markdown, so it (and the markdown parser) loads only when it is opened. */
const ChangelogDialog = lazy(() => import('./ChangelogDialog'))

const drawerPaperSx = { width: 'min(300px, 86vw)', display: 'flex', flexDirection: 'column' }

/**
 * The navigation drawer of narrow screens: app name, the main pages, and a
 * footer with the profile link and the version. Choosing anything closes it
 * through `onClose`; the version also opens the changelog, which outlives the drawer.
 */
export default function NavDrawer({ open, onClose, user }) {
  const [changelogRelease, setChangelogRelease] = useState(null)

  return (
    <>
      <Drawer anchor="left" open={open} onClose={onClose} slotProps={{ paper: { sx: drawerPaperSx, 'aria-label': 'Navigation' } }}>
        <NavDrawerHeader onClose={onClose} />
        <Box role="presentation" onClick={onClose} onKeyDown={onClose}>
          <Box component="nav" aria-label="Main">
            <List sx={{ px: 1.5, py: 1 }}>
              {getNavItems(user).map(item => <NavDrawerItem key={item.to} to={item.to} icon={item.icon} primary={item.label} />)}
            </List>
          </Box>
          <NavDrawerFooter user={user} onOpenChangelog={setChangelogRelease} />
        </Box>
      </Drawer>
      {changelogRelease && (
        <Suspense fallback={null}>
          <ChangelogDialog
            onClose={() => setChangelogRelease(null)}
            version={changelogRelease.version}
            rawVersion={changelogRelease.rawVersion || changelogRelease.version}
          />
        </Suspense>
      )}
    </>
  )
}
