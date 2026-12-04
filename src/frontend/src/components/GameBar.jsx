import React, { Suspense, useState } from 'react'
import './gamebar.css'
import { AppBar, Toolbar, Box, IconButton } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import NavDrawer from './NavDrawer'
import BrandLogo from './AppHeader/BrandLogo'
import XpStatus from './AppHeader/XpStatus'
import AccountActions, { GuestActions } from './AppHeader/AccountActions'
import { useAuth } from '../contexts/AuthContext'
import lazyOrNothing from '../utils/lazyOrNothing'

/** Not needed for the first paint; it loads (and asks for the release info) right after. */
const VersionBadge = lazyOrNothing(() => import('./VersionBadge'))

const toolbarSx = { gap: { xs: 0.5, sm: 1 }, minHeight: { xs: 56, sm: 64 } }
const menuButtonSx = { mr: { xs: 0, sm: 1 } }
const versionSlotSx = { flexGrow: 1, display: 'flex', justifyContent: 'center' }
/** Phones need the room for the XP bar and account actions. */
const versionBadgeSx = { display: { xs: 'none', sm: 'flex' } }

const isFocusNavigationKey = event => event?.type === 'keydown' && (event.key === 'Tab' || event.key === 'Shift')

export default function GameBar() {
  const { user } = useAuth()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  const closeDrawer = event => {
    if (isFocusNavigationKey(event)) return
    setIsDrawerOpen(false)
  }

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={toolbarSx}>
        <IconButton edge="start" color="inherit" aria-label="open navigation" onClick={() => setIsDrawerOpen(true)} sx={menuButtonSx}>
          <MenuIcon />
        </IconButton>
        <NavDrawer open={isDrawerOpen} onClose={closeDrawer} user={user} />
        <BrandLogo />
        <Box sx={versionSlotSx}>
          <Box sx={versionBadgeSx}>
            <Suspense fallback={null}>
              <VersionBadge />
            </Suspense>
          </Box>
        </Box>
        {user && <XpStatus user={user} />}
        {user ? <AccountActions user={user} /> : <GuestActions />}
      </Toolbar>
    </AppBar>
  )
}
