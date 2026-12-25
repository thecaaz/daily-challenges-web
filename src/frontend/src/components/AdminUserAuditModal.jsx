import React from 'react'
import { Box, Dialog, DialogContent, DialogActions, Typography } from '@mui/material'
import AppButton from './ui/AppButton'
import DialogHeader from './ui/DialogHeader'
import formatNumber from '../utils/formatNumber'
import useXpEventAudit from '../hooks/useXpEventAudit'
import XpEventFilters from './AdminUsers/XpEventFilters'
import XpEventsTable from './AdminUsers/XpEventsTable'
import UserLink from './ui/UserLink'
import { surfaceRadius } from '../styles/tokens'

export { XP_EVENT_TYPES } from './AdminUsers/XpEventFilters'
export { nextDay, buildFilterParams } from '../hooks/useXpEventAudit'

const eventsCardSx = { border: '1px solid', borderColor: 'divider', borderRadius: surfaceRadius.tile, overflowX: 'auto' }

function AuditedUserName({ userId, username }) {
  if (!username) return `User ${userId}`
  return <UserLink userId={userId}>{username}</UserLink>
}

function XpEventsPager({ audit }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        Showing {formatNumber(audit.items.length)} of {formatNumber(audit.totalCount)}
      </Typography>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <AppButton size="small" variant="outlined" disabled={!audit.hasPreviousPage} onClick={audit.goToPreviousPage}>Prev</AppButton>
        <AppButton size="small" variant="outlined" disabled={!audit.hasNextPage} onClick={audit.goToNextPage}>Next</AppButton>
      </Box>
    </Box>
  )
}

export default function AdminUserAuditModal({ open, onClose, userId, username }) {
  const audit = useXpEventAudit({ open, userId })

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <DialogHeader
        title={<>XP Audit — <AuditedUserName userId={userId} username={username} /></>}
        subtitle="Every XP change of this user, filtered by date and type."
        onClose={onClose}
        closeLabel="close"
      />
      <DialogContent sx={{ px: 3, pt: 1.5 }}>
        <XpEventFilters audit={audit} />
        <Box sx={eventsCardSx}>
          <XpEventsTable events={audit.items} />
        </Box>
        <XpEventsPager audit={audit} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <AppButton variant="outlined" onClick={audit.exportCsv}>Export CSV</AppButton>
        <AppButton onClick={onClose}>Close</AppButton>
      </DialogActions>
    </Dialog>
  )
}
