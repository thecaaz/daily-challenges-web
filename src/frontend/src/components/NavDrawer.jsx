import React from 'react'
import { Drawer, Box, List } from '@mui/material'
import NavDrawerItem from './NavDrawerItem'
import { getNavItems } from './navItems'

export default function NavDrawer({ open, onClose, user }) {
  return (
    <Drawer anchor="left" open={open} onClose={onClose}>
      <Box sx={{ width: 250 }} role="presentation" onClick={onClose} onKeyDown={onClose}>
        <List>
          {getNavItems(user).map(item => <NavDrawerItem key={item.to} to={item.to} icon={item.icon} primary={item.label} />)}
        </List>
      </Box>
    </Drawer>
  )
}
