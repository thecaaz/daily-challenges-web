import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar, Box, Typography, IconButton, Tooltip } from '@mui/material'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import LogoutIcon from '@mui/icons-material/Logout'
import AppButton from '../ui/AppButton'
import NotificationBell from '../NotificationBell'
import { useAuth } from '../../contexts/AuthContext'
import { useThemeMode } from '../../contexts/ThemeContext'

const profileLinkSx = {
  display: { xs: 'none', md: 'flex' },
  alignItems: 'center',
  gap: 1,
  minHeight: 44,
  px: 1,
  borderRadius: '12px',
  textDecoration: 'none',
  color: 'inherit',
  '&:hover': { bgcolor: 'action.hover' },
}
const profileAvatarSx = { width: 30, height: 30, fontSize: 11, fontWeight: 700, bgcolor: 'primary.dark', color: '#fff' }
/** Phones get an icon-only logout button so the header fits. */
const logoutButtonSx = { minWidth: { xs: 40, sm: 64 }, px: { xs: 0, sm: 2 } }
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
 * Theme toggle, notifications, profile link and logout for a logged-in user.
 * Logging out always lands on home: logout() clears the local session even
 * when the server call fails.
 */
export default function AccountActions({ user }) {
  const { logout } = useAuth()
  const { mode, toggleMode } = useThemeMode()
  const navigate = useNavigate()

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
      <Tooltip title={mode === 'dark' ? 'Light theme' : 'Dark theme'}>
        <IconButton aria-label="Toggle color scheme" onClick={toggleMode} sx={{ color: 'inherit' }}>
          {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
        </IconButton>
      </Tooltip>
      <NotificationBell />
      <Box component={Link} to={`/users/${user.id}`} sx={profileLinkSx}>
        <Avatar aria-hidden="true" sx={profileAvatarSx}>{(user.username || '?').slice(0, 2).toUpperCase()}</Avatar>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {user.username}
        </Typography>
      </Box>
      <AppButton variant="contained" color="primary" size="small" onClick={handleLogout} aria-label="Logout" sx={logoutButtonSx}>
        <LogoutIcon fontSize="small" sx={logoutIconSx} />
        <Box component="span" sx={logoutLabelSx}>Logout</Box>
      </AppButton>
    </Box>
  )
}
