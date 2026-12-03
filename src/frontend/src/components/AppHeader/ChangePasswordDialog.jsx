import React from 'react'
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material'
import AppButton from '../ui/AppButton'
import useChangePasswordDialog from '../../hooks/useChangePasswordDialog'

const fieldStyle = { marginTop: 8 }

/** Rendered only while open; loaded lazily by AccountActions. */
export default function ChangePasswordDialog({ onClose }) {
  const { form, setField, error, isSaving, submit } = useChangePasswordDialog(onClose)

  const handleSubmit = event => {
    event.preventDefault()
    submit()
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Change password</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Current password"
            type="password"
            autoComplete="current-password"
            fullWidth
            value={form.currentPassword}
            onChange={event => setField('currentPassword', event.target.value)}
            style={fieldStyle}
          />
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            fullWidth
            value={form.newPassword}
            onChange={event => setField('newPassword', event.target.value)}
            error={!!error}
            helperText={error || 'All other devices will be logged out.'}
            style={fieldStyle}
          />
        </DialogContent>
        <DialogActions>
          <AppButton variant="text" onClick={onClose}>Cancel</AppButton>
          <AppButton variant="contained" type="submit" disabled={isSaving}>Change password</AppButton>
        </DialogActions>
      </form>
    </Dialog>
  )
}
