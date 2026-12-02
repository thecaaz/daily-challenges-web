import React from 'react'
import { Box } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { Link, useLocation } from 'react-router-dom'
import { getNavItems, isNavItemActive } from '../navItems'
import { dashboardRadius } from '../../styles/tokens'

/** Wide screens show the main navigation in the app bar; narrower ones use the drawer instead. */
export const WIDE_NAV_QUERY = '@media (min-width: 1280px)'

const navSx = { display: 'none', gap: 0.25, ml: 1, mr: 'auto', [WIDE_NAV_QUERY]: { display: 'flex' } }

const linkSx = theme => ({
  display: 'flex',
  alignItems: 'center',
  minHeight: 44,
  px: 1.5,
  borderRadius: dashboardRadius.item,
  fontSize: 14,
  fontWeight: 500,
  color: 'text.secondary',
  textDecoration: 'none',
  '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
  '&[aria-current="page"]': { color: 'text.primary', fontWeight: 600, bgcolor: alpha(theme.palette.primary.main, 0.16) },
})

export default function MainNav({ user }) {
  const { pathname } = useLocation()

  return (
    <Box component="nav" aria-label="Main" sx={navSx}>
      {getNavItems(user).map(item => (
        <Box
          key={item.to}
          component={Link}
          to={item.to}
          aria-current={isNavItemActive(item.to, pathname) ? 'page' : undefined}
          sx={linkSx}
        >
          {item.label}
        </Box>
      ))}
    </Box>
  )
}
