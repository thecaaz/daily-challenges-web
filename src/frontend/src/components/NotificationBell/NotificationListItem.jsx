import React from 'react'
import { IconButton, ButtonBase, Box, Typography } from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import timeAgo from '../../utils/timeAgo'
import tokens from '../../styles/tokens'
import NotificationIcon from './NotificationIcon'

const READ_FONT_WEIGHT = 400
const UNREAD_FONT_WEIGHT = 600

const openButtonSx = { display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 1, minWidth: 0, p: '10px 0 10px 12px', textAlign: 'left', borderRadius: 0 }
const removeButtonSx = { width: 44, height: 44, alignSelf: 'center', color: 'text.secondary' }
const timeSx = { display: 'block', color: 'text.secondary', fontSize: 12, mt: 0.25 }

/** One notification: its icon, message and age open it; the bin removes it. Unread ones are tinted and bold. */
export default function NotificationListItem({ notification, onClick, onRemove }) {
  const { isRead } = notification

  return (
    <Box component="li" sx={itemSxFor(isRead)}>
      <ButtonBase onClick={onClick} sx={openButtonSx}>
        <NotificationIcon n={notification} isRead={isRead} />
        <Box sx={{ minWidth: 0, pt: 0.25 }}>
          <Typography variant="body2" sx={{ fontSize: 13, lineHeight: 1.35, fontWeight: isRead ? READ_FONT_WEIGHT : UNREAD_FONT_WEIGHT }}>
            {notification.message}
          </Typography>
          <Typography component="span" sx={timeSx}>
            {timeAgo(notification.createdAt)}{isRead ? '' : ' · unread'}
          </Typography>
        </Box>
      </ButtonBase>

      <IconButton aria-label="Remove notification" size="small" onClick={onRemove} sx={removeButtonSx}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Box>
  )
}

function itemSxFor(isRead) {
  return theme => ({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) 44px',
    gap: 0.5,
    pr: 0.5,
    borderBottom: '1px solid',
    borderColor: 'divider',
    bgcolor: isRead ? 'transparent' : tokens(theme.palette.mode).surface2,
    '&:last-of-type': { borderBottom: 0 },
    '&:hover': { bgcolor: 'action.hover' },
  })
}
