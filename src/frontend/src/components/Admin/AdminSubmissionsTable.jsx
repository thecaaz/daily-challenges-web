import React from 'react'
import { Box, Table, TableHead, TableRow, TableCell, TableBody, TextField, Typography } from '@mui/material'
import AppButton from '../ui/AppButton'
import { formatDateTime } from '../../utils/dateFormat'
import { isNonNumericScore } from '../../utils/parseScore'
import { warningOrange } from '../../styles/tokens'
import OptionalUserLink from '../ui/OptionalUserLink'
import { adminPanelSx, adminPanelTitleSx } from './adminPanelSx'

const NOT_A_NUMBER_STYLE = { color: warningOrange, fontSize: '0.75rem', marginTop: 2 }
const scrollSx = { overflowX: 'auto', mx: { xs: -1.5, sm: -2 }, px: { xs: 1.5, sm: 2 } }

/**
 * Moderation table for one game's submissions: edit a score inline, then save
 * or delete the row.
 */
export default function AdminSubmissionsTable({ submissions, onScoreChange, onSave, onDelete }) {
  return (
    <Box sx={adminPanelSx}>
      <Typography component="h3" sx={adminPanelTitleSx}>Submissions</Typography>
      <Box sx={scrollSx}>
        <Table sx={{ minWidth: 560, '& td': { py: 1 } }}>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Username</TableCell>
              <TableCell>Score</TableCell>
              <TableCell>Created</TableCell>
              <TableCell></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {submissions.map(submission => (
              <SubmissionRow
                key={submission.id}
                submission={submission}
                onScoreChange={onScoreChange}
                onSave={onSave}
                onDelete={onDelete}
              />
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}

function SubmissionRow({ submission, onScoreChange, onSave, onDelete }) {
  return (
    <TableRow>
      <TableCell>{submission.id}</TableCell>
      <TableCell><OptionalUserLink userId={submission.userId}>{submission.username}</OptionalUserLink></TableCell>
      <TableCell>
        <TextField
          size="small"
          value={submission.score ?? ''}
          onChange={e => onScoreChange(submission.id, e.target.value)}
          slotProps={{ htmlInput: { 'aria-label': `Score of submission ${submission.id}` } }}
          sx={{ width: 140 }}
        />
        {isNonNumericScore(submission.score) && <div style={NOT_A_NUMBER_STYLE}>Not a number</div>}
      </TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>{formatDateTime(submission.createdAt)}</TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
        <AppButton size="small" onClick={() => onSave(submission)}>Save</AppButton>
        <AppButton size="small" variant="text" color="error" onClick={() => onDelete(submission.id)} sx={{ ml: 0.5 }}>Delete</AppButton>
      </TableCell>
    </TableRow>
  )
}
