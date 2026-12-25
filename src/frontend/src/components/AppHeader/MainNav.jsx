import React from 'react'
import { Box } from '@mui/material'
import { Link, useLocation } from 'react-router-dom'
import { getNavItems, isNavItemActive } from '../navItems'
import { monoFont } from '../../styles/tokens'

/** Wide screens show the main navigation in the app bar; narrower ones use the drawer instead. */
export const WIDE_NAV_QUERY = '@media (min-width: 1280px)'

const navSx = { display: 'none', ml: 1, mr: 'auto', border: '1px solid', borderColor: 'divider', [WIDE_NAV_QUERY]: { display: 'flex' } }

const linkSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 0.75,
  minHeight: 42,
  px: 1.25,
  fontFamily: monoFont,
  fontSize: 12,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'text.secondary',
  textDecoration: 'none',
  borderRight: '1px solid',
  borderColor: 'divider',
  '&:last-of-type': { borderRight: 0 },
  '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
  '&[aria-current="page"]': { color: 'secondary.contrastText', bgcolor: 'secondary.main' },
}

const adminTagSx = { fontSize: 9, px: 0.75, py: 0.1, border: '1px solid currentColor', borderRadius: '2px' }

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
          {item.to === '/admin' && <Box component="span" aria-hidden="true" sx={adminTagSx}>admin</Box>}
        </Box>
      ))}
    </Box>
  )
}
