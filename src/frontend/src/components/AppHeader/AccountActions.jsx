import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Box, Typography, IconButton, Tooltip } from '@mui/material'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import LogoutIcon from '@mui/icons-material/Logout'
import AppButton from '../ui/AppButton'
import NotificationBell from '../NotificationBell'
import { useAuth } from '../../contexts/AuthContext'
import { useThemeMode } from '../../contexts/ThemeContext'
import PlayerAvatar from '../ui/PlayerAvatar'
import { monoFont } from '../../styles/tokens'

const profileLinkSx = {
  display: { xs: 'none', md: 'flex' },
  alignItems: 'center',
  gap: 1,
  minHeight: 44,
  pl: 0.5,
  pr: 1,
  borderRadius: '4px',
  fontFamily: monoFont,
  textDecoration: 'none',
  color: 'inherit',
  '&:hover': { bgcolor: 'action.hover' },
}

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
    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0, sm: 0.5 } }}>
      <Tooltip title={mode === 'dark' ? 'Light theme' : 'Dark theme'}>
        <IconButton aria-label="Toggle color scheme" onClick={toggleMode} sx={{ color: 'inherit' }}>
          {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
        </IconButton>
      </Tooltip>
      <NotificationBell />
      <Box component={Link} to={`/users/${user.id}`} aria-label={`${user.username}, your profile`} sx={profileLinkSx}>
        <PlayerAvatar userId={user.id} username={user.username} size={32} shape="rounded" />
        <Typography variant="body2" sx={{ fontFamily: monoFont, fontSize: 13, display: { xs: 'none', xl: 'block' } }}>
          {user.username}
        </Typography>
      </Box>
      <Tooltip title="Log out">
        <IconButton onClick={handleLogout} aria-label="Logout" sx={{ color: 'inherit' }}>
          <LogoutIcon />
        </IconButton>
      </Tooltip>
    </Box>
  )
}
