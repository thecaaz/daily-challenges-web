import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconButton, Badge, Popover } from '@mui/material'
import NotificationsIcon from '@mui/icons-material/Notifications'
import { useAuth } from '../../contexts/AuthContext'
import useNotifications from '../../hooks/useNotifications'
import { notificationRoute } from './notificationTypes'
import NotificationPanel from './NotificationPanel'

const MAX_BADGE_COUNT = 99
const PANEL_ID = 'notification-panel'

const bellButtonSx = { width: 44, height: 44 }
const badgeSx = { '& .MuiBadge-badge': { minWidth: 18, height: 18, px: 0.6, fontSize: 11, fontWeight: 700 } }
const popoverAnchorOrigin = { vertical: 'bottom', horizontal: 'right' }
const popoverTransformOrigin = { vertical: 'top', horizontal: 'right' }
const popoverSlotProps = { paper: { id: PANEL_ID, role: 'dialog', 'aria-label': 'Notifications', sx: { width: 'min(360px, calc(100vw - 24px))', mt: 1 } } }

/** "Notifications" plus the unread count, when there are unread ones. */
const bellLabel = unreadCount => (unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications')

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [anchorEl, setAnchorEl] = useState(null)
  const { unreadCount, notifications, loadRecent, markRead, markAllRead, remove } = useNotifications(user)

  const handleOpen = (event) => {
    setAnchorEl(event.currentTarget)
    loadRecent()
  }

  const handleClose = () => setAnchorEl(null)

  const handleClickNotification = async (notification) => {
    await markRead(notification)
    handleClose()
    const route = notificationRoute(notification, user)
    if (route) navigate(route)
  }

  const handleRemoveNotification = (event, notification) => {
    event.stopPropagation()
    remove(notification)
  }

  if (!user) return null

  const isOpen = Boolean(anchorEl)

  return (
    <>
      <IconButton
        color="inherit"
        onClick={handleOpen}
        aria-label={bellLabel(unreadCount)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? PANEL_ID : undefined}
        sx={bellButtonSx}
      >
        <Badge badgeContent={unreadCount} color="error" max={MAX_BADGE_COUNT} sx={badgeSx}>
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Popover
        open={isOpen}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={popoverAnchorOrigin}
        transformOrigin={popoverTransformOrigin}
        slotProps={popoverSlotProps}
      >
        <NotificationPanel
          notifications={notifications}
          hasUnread={unreadCount > 0}
          onMarkAllRead={markAllRead}
          onOpen={handleClickNotification}
          onRemove={handleRemoveNotification}
        />
      </Popover>
    </>
  )
}
