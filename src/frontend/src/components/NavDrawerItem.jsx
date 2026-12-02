import React from 'react'
import { ListItemButton, ListItemIcon, ListItemText } from '@mui/material'
import { Link, useLocation } from 'react-router-dom'
import { isNavItemActive } from './navItems'

export default function NavDrawerItem({ to, icon, primary }) {
  const location = useLocation()

  return (
    <ListItemButton
      component={Link}
      to={to}
      selected={isNavItemActive(to, location.pathname)}
      sx={{ '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: (theme) => theme.palette.action.selected } }}
    >
      {icon ? <ListItemIcon>{icon}</ListItemIcon> : null}
      <ListItemText primary={primary} />
    </ListItemButton>
  )
}
