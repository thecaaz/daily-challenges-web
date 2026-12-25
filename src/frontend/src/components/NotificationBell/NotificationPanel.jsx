import React from 'react'
import { Box, Typography } from '@mui/material'
import AppButton from '../ui/AppButton'
import NotificationListItem from './NotificationListItem'

const headerSx = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 64, p: '10px 8px 10px 16px', borderBottom: '1px solid', borderColor: 'divider' }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 18 }
const markAllReadSx = { minHeight: 44, px: 1.25, borderRadius: '10px', fontSize: 13 }
const listSx = { listStyle: 'none', m: 0, p: 0, maxHeight: 'min(420px, 70vh)', overflow: 'auto' }
const emptySx = { p: 3.5, textAlign: 'center', color: 'text.secondary', fontSize: 14 }

/** The content of the notification popover: a header with "Mark all read" and the recent notifications. */
export default function NotificationPanel({ notifications, hasUnread, onMarkAllRead, onOpen, onRemove }) {
  return (
    <>
      <Box sx={headerSx}>
        <Typography component="h2" sx={titleSx}>Notifications</Typography>
        {hasUnread && (
          <AppButton variant="text" size="small" onClick={onMarkAllRead} sx={markAllReadSx}>
            Mark all read
          </AppButton>
        )}
      </Box>

      {notifications.length === 0
        ? <Typography sx={emptySx}>No notifications yet</Typography>
        : (
          <Box component="ul" sx={listSx}>
            {notifications.map(notification => (
              <NotificationListItem
                key={notification.id}
                notification={notification}
                onClick={() => onOpen(notification)}
                onRemove={(event) => onRemove(event, notification)}
              />
            ))}
          </Box>
        )}
    </>
  )
}
