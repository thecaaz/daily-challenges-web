import React from 'react'
import { ListItemButton, ListItemIcon, ListItemText } from '@mui/material'
import { Link, useLocation } from 'react-router-dom'
import { isNavItemActive } from './navItems'

const itemSx = { minHeight: 48, px: 1.75, gap: 1.75, '&.Mui-selected .MuiListItemText-primary': { fontWeight: 600 } }
const iconSx = { minWidth: 0, color: 'inherit' }

/** A drawer link; the current page gets the accent-soft highlight and `aria-current`. */
export default function NavDrawerItem({ to, icon, primary }) {
  const location = useLocation()
  const isCurrent = isNavItemActive(to, location.pathname)

  return (
    <ListItemButton component={Link} to={to} selected={isCurrent} aria-current={isCurrent ? 'page' : undefined} sx={itemSx}>
      {icon ? <ListItemIcon sx={iconSx}>{icon}</ListItemIcon> : null}
      <ListItemText primary={primary} slotProps={{ primary: { sx: { fontWeight: 500 } } }} />
    </ListItemButton>
  )
}
