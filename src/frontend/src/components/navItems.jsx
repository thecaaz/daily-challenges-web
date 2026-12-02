import React from 'react'
import DashboardIcon from '@mui/icons-material/Dashboard'
import SportsEsportsIcon from '@mui/icons-material/SportsEsports'
import PeopleIcon from '@mui/icons-material/People'
import GroupsIcon from '@mui/icons-material/Groups'
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings'
import ExtensionIcon from '@mui/icons-material/Extension'

/** The main navigation targets `user` may visit, shared by the drawer and the inline app-bar nav. */
export function getNavItems(user) {
  return [
    { to: '/', label: 'Home', icon: <DashboardIcon /> },
    { to: '/games', label: 'Games', icon: <SportsEsportsIcon /> },
    user && { to: '/friends', label: 'Friends', icon: <PeopleIcon /> },
    user && { to: '/leagues', label: 'Leagues', icon: <GroupsIcon /> },
    user?.isAdmin && { to: '/admin', label: 'Admin', icon: <AdminPanelSettingsIcon /> },
    { to: '/extension', label: 'Extension', icon: <ExtensionIcon /> },
  ].filter(Boolean)
}

/** Whether `pathname` is inside the nav target `to` ("/" only matches itself). */
export function isNavItemActive(to, pathname) {
  if (to === '/') return pathname === '/'
  return pathname.startsWith(to)
}
