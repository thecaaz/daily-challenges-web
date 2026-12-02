import React, { useEffect, useState } from 'react'
import { Stack, TextField, Alert, Box, Paper, Typography } from '@mui/material'
import AppButton from '../ui/AppButton'
import ImageUpload from '../ui/ImageUpload/ImageUpload'
import useImageUpload from '../../hooks/useImageUpload'
import { useSnackbar } from '../../contexts/SnackbarContext'
import useRequireAuth from '../../hooks/useRequireAuth'
import useConfirm from '../../hooks/useConfirm'
import useSubmitScore from '../../hooks/useSubmitScore'
import ConfirmDialog from '../ui/ConfirmDialog'
import { NON_NUMERIC_SCORE_WARNING, findSubmissionProblem, trimScore } from './submissionRules'
import { isNonNumericScore } from '../../utils/parseScore'
import { surfaceRadius } from '../../styles/tokens'

const FORM_MAX_WIDTH = 560
const cardSx = { borderRadius: surfaceRadius.card, p: { xs: 2, sm: 2.5 }, minWidth: 0 }
const titleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 21, lineHeight: 1.2 }
const NON_NUMERIC_CONFIRMATION = {
  title: 'Non-numeric score',
  message: `${NON_NUMERIC_SCORE_WARNING} Submit anyway?`,
  confirmText: 'Submit',
  confirmColor: 'primary',
}

/**
 * Score + screenshot submission for a game. `initialScore` and
 * `initialScreenshot` prefill the form (e.g. from an extension capture) and
 * are followed when they change. See useSubmitScore for `onSubmitted`.
 */
export default function SubmissionForm({ gameId, initialScore = '', initialScreenshot = null, hasSubmitted = false, onCancel, onSubmitted }) {
  const { showSnackbar } = useSnackbar()
  const { user } = useRequireAuth()
  const { confirm, dialogProps } = useConfirm()
  const { submit, isSubmitting } = useSubmitScore(gameId, onSubmitted)

  const [score, setScore] = useState(initialScore)
  const { screenshot, previewUrl, setScreenshot, onFileChange, clear } = useImageUpload(showSnackbar)

  useEffect(() => {
    if (initialScore !== undefined && initialScore !== score) setScore(initialScore)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new initialScore from the caller resets the field
  }, [initialScore])

  useEffect(() => {
    if (initialScreenshot) setScreenshot(initialScreenshot)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new initialScreenshot from the caller replaces the upload
  }, [initialScreenshot])

  const isDuplicate = !!(user && user.id && hasSubmitted)
  const showNonNumericWarning = isNonNumericScore(score)

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault()

    const problem = findSubmissionProblem({ isDuplicate, screenshot, score })
    if (problem) {
      showSnackbar(problem, 'error')
      return
    }
    if (isNonNumericScore(score) && !(await confirm(NON_NUMERIC_CONFIRMATION))) return

    await submit(trimScore(score), screenshot)
  }

  const handleCancel = () => {
    onCancel()
    clear()
    setScore('')
  }

  return (
    <Paper elevation={0} component="section" aria-label="Submit your score" sx={cardSx}>
      <Typography component="h2" sx={titleSx}>Your result</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Enter the score and attach a screenshot that shows it.</Typography>
      <form onSubmit={handleSubmit}>
        <Stack spacing={2} sx={{ maxWidth: FORM_MAX_WIDTH, mt: 2.5 }}>
          <TextField label="Score" value={score} onChange={e => setScore(e.target.value)} required />
          {showNonNumericWarning && (
            <Alert severity="warning" sx={{ py: 0 }}>{NON_NUMERIC_SCORE_WARNING}</Alert>
          )}
          <ImageUpload onFileChange={onFileChange} previewUrl={previewUrl} onRemove={clear} />
          <Box sx={{ display: 'flex', gap: 1 }}>
            <AppButton type="submit" disabled={isSubmitting || hasSubmitted}>Submit</AppButton>
            {onCancel && <AppButton variant="outlined" onClick={handleCancel}>Cancel</AppButton>}
          </Box>
        </Stack>
      </form>
      <ConfirmDialog {...dialogProps} />
    </Paper>
  )
}
