import React from 'react'
import { Box, TableRow, TableCell, TextField } from '@mui/material'
import AppButton from '../ui/AppButton'
import formatNumber from '../../utils/formatNumber'
import UserLink from '../ui/UserLink'

const numberCellSx = { fontVariantNumeric: 'tabular-nums' }
const actionsSx = { display: 'flex', alignItems: 'center', gap: 0.75 }

function UsernameCell({ user }) {
  if (!user.id) return <TableCell>{user.username}</TableCell>
  return (
    <TableCell sx={{ fontWeight: 600 }}>
      <UserLink userId={user.id}>{user.username}</UserLink>
    </TableCell>
  )
}

/**
 * One user in the admin list with XP adjustment and account actions.
 *
 * @param {object} props
 * @param {object} props.user
 * @param {boolean} props.canDelete
 * @param {object} props.xp - state returned by useXpAdjustment.
 * @param {{ openAudit: Function, openSetPassword: Function, deleteUser: Function }} props.actions
 */
export default function AdminUserRow({ user, canDelete, xp, actions }) {
  const hasValidAmount = xp.isValid(user.id)

  return (
    <TableRow>
      <TableCell sx={{ color: 'text.secondary' }}>{user.id}</TableCell>
      <UsernameCell user={user} />
      <TableCell sx={numberCellSx}>{formatNumber(user.totalXp)}</TableCell>
      <TableCell sx={numberCellSx}>{user.level}</TableCell>
      <TableCell sx={numberCellSx}>{formatNumber(user.xpToNextLevel)}</TableCell>
      <TableCell sx={numberCellSx}>{user.streak}</TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap' }}>
        <Box sx={actionsSx}>
          <TextField
            type="number"
            size="small"
            value={xp.amountFor(user.id)}
            onChange={event => xp.setAmount(user.id, event.target.value)}
            error={xp.isInvalidInput(user.id)}
            slotProps={{ htmlInput: { step: 1, min: 1, 'aria-label': `XP amount for ${user.username}` } }}
            sx={{ width: 96, flexShrink: 0 }}
          />
          <AppButton size="small" disabled={!hasValidAmount} onClick={() => xp.add(user.id)}>Add</AppButton>
          <AppButton size="small" variant="outlined" disabled={!hasValidAmount} onClick={() => xp.deduct(user.id)}>Deduct</AppButton>
          <AppButton size="small" variant="text" onClick={() => actions.openAudit(user)}>Audit</AppButton>
          <AppButton size="small" variant="outlined" onClick={() => actions.openSetPassword(user.id)}>Set Password</AppButton>
          {canDelete && (
            <AppButton size="small" variant="text" color="error" onClick={() => actions.deleteUser(user.id)}>Delete</AppButton>
          )}
        </Box>
      </TableCell>
    </TableRow>
  )
}
