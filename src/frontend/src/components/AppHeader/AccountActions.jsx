import React, { Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Box, Typography, IconButton } from '@mui/material'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import LogoutIcon from '@mui/icons-material/Logout'
import KeyIcon from '@mui/icons-material/Key'
import AppButton from '../ui/AppButton'
import NotificationBell from '../NotificationBell'
import { useAuth } from '../../contexts/AuthContext'
import { useThemeMode } from '../../contexts/ThemeContext'
import lazyOrNothing from '../../utils/lazyOrNothing'
import DialogLoadFailed from './DialogLoadFailed'

/** Loaded on first use: most visits never open it, so it stays out of the initial bundle. */
const ChangePasswordDialog = lazyOrNothing(() => import('./ChangePasswordDialog'), DialogLoadFailed)

const profileLinkSx = { textDecoration: 'none', color: 'inherit', mx: 1, display: { xs: 'none', md: 'block' } }
/** Phones get an icon-only logout button so the header fits. */
const logoutButtonSx = { minWidth: { xs: 0, sm: 64 }, px: { xs: 1, sm: 1.25 } }
const logoutIconSx = { display: { xs: 'block', sm: 'none' } }
const logoutLabelSx = { display: { xs: 'none', sm: 'inline' } }

export function GuestActions() {
  return (
    <Box sx={{ display: 'flex', gap: 1 }}>
      <AppButton to="/login" variant="outlined" color="primary" size="small">Login</AppButton>
      <AppButton to="/register" variant="contained" color="primary" size="small">Register</AppButton>
    </Box>
  )
}

/**
 * Theme toggle, notifications, profile link, password change and logout for a logged-in user.
 * Logging out always lands on home: logout() clears the local session even
 * when the server call fails.
 */
export default function AccountActions({ user }) {
  const { logout } = useAuth()
  const { mode, toggleMode } = useThemeMode()
  const navigate = useNavigate()
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
    } finally {
      navigate('/')
    }
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <IconButton aria-label="Toggle color scheme" size="small" onClick={toggleMode} sx={{ color: 'inherit' }}>
        {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
      </IconButton>
      <NotificationBell />
      <Box component={Link} to={`/users/${user.id}`} sx={profileLinkSx}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {user.username}
        </Typography>
      </Box>
      <IconButton aria-label="Change password" size="small" onClick={() => setIsChangingPassword(true)} sx={{ color: 'inherit' }}>
        <KeyIcon />
      </IconButton>
      {isChangingPassword && (
        <Suspense fallback={null}>
          <ChangePasswordDialog onClose={() => setIsChangingPassword(false)} />
        </Suspense>
      )}
      <AppButton variant="contained" color="primary" size="small" onClick={handleLogout} aria-label="Logout" sx={logoutButtonSx}>
        <LogoutIcon fontSize="small" sx={logoutIconSx} />
        <Box component="span" sx={logoutLabelSx}>Logout</Box>
      </AppButton>
    </Box>
  )
}
