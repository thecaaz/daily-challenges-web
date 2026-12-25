import React from 'react'
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material'
import AppButton from '../ui/AppButton'

/** `passwordDialog` is the state returned by useSetPasswordDialog. */
export default function SetPasswordDialog({ passwordDialog }) {
  const { isOpen, close, password, setPassword, error, submit } = passwordDialog

  return (
    <Dialog open={isOpen} onClose={close} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ pt: 2.5 }}>Set Password</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          label="New Password"
          type="password"
          fullWidth
          value={password}
          onChange={event => setPassword(event.target.value)}
          error={!!error}
          helperText={error}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <AppButton variant="outlined" onClick={close}>Cancel</AppButton>
        <AppButton variant="contained" onClick={submit}>Confirm</AppButton>
      </DialogActions>
    </Dialog>
  )
}
