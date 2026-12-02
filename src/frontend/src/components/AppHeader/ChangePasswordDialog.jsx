import React from 'react'
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material'
import AppButton from '../ui/AppButton'

const fieldStyle = { marginTop: 8 }

/** `dialog` is the state returned by useChangePasswordDialog. */
export default function ChangePasswordDialog({ dialog }) {
  const { isOpen, close, form, setField, error, isSaving, submit } = dialog

  const handleSubmit = event => {
    event.preventDefault()
    submit()
  }

  return (
    <Dialog open={isOpen} onClose={close} maxWidth="xs" fullWidth>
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
          <AppButton variant="text" onClick={close}>Cancel</AppButton>
          <AppButton variant="contained" type="submit" disabled={isSaving}>Change password</AppButton>
        </DialogActions>
      </form>
    </Dialog>
  )
}
