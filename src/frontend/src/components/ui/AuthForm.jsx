import React from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Paper, Stack, TextField, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import AppButton from './AppButton'
import AuthHeading from './AuthHeading'
import useCredentialsForm from '../../hooks/useCredentialsForm'
import { surfaceRadius } from '../../styles/tokens'

const DEFAULT_SUBMIT_LABELS = { idle: 'Submit', loading: 'Submitting…' }

const pageSx = { display: 'flex', justifyContent: 'center', pt: { xs: 2, sm: 6 } }
const cardSx = { p: { xs: 3, sm: 5 }, width: '100%', maxWidth: 440, borderRadius: surfaceRadius.card }

/**
 * Login/Register form layout. `credentials` sets the validator and field
 * hints/limits (see utils/credentialRules); the username is trimmed before
 * `onSubmit(username, password)`.
 *
 * @param {{ heading: { title, subtitle? }, submitLabels?: { idle, loading },
 *   alternative?: { prefix?, text, to }, credentials: object, onSubmit: Function }} props
 */
export default function AuthForm({ heading, submitLabels = DEFAULT_SUBMIT_LABELS, alternative, credentials, onSubmit }) {
  const { values, errors, loading, handleUsernameChange, handlePasswordChange, handleSubmit } =
    useCredentialsForm(credentials.validate, onSubmit)
  const submitLabel = loading ? submitLabels.loading : submitLabels.idle

  return (
    <Box sx={pageSx}>
      <Paper elevation={0} sx={cardSx}>
        <AuthHeading {...heading} />

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Username"
              value={values.username}
              onChange={handleUsernameChange}
              required
              autoComplete="username"
              autoFocus
              error={Boolean(errors.username)}
              helperText={errors.username || credentials.username.hint}
              slotProps={{ htmlInput: credentials.username.inputProps }}
            />
            <TextField
              label="Password"
              type="password"
              value={values.password}
              onChange={handlePasswordChange}
              required
              autoComplete={credentials.password.autoComplete}
              error={Boolean(errors.password)}
              helperText={errors.password || credentials.password.hint}
              slotProps={{ htmlInput: credentials.password.inputProps }}
            />
            <AppButton
              type="submit"
              variant="contained"
              color="primary"
              size="large"
              disabled={loading}
              fullWidth
              sx={{ mt: 1 }}
            >
              {submitLabel}
            </AppButton>
          </Stack>
        </Box>

        {alternative && <AlternativeLink {...alternative} />}
      </Paper>
    </Box>
  )
}

function AlternativeLink({ prefix, text, to }) {
  return (
    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 3, pt: 2.5, textAlign: 'center', borderTop: '1px solid', borderColor: 'divider' }}>
      {prefix && <span>{prefix} </span>}
      <AccentLink to={to}>{text}</AccentLink>
    </Typography>
  )
}

function AccentLink({ to, children }) {
  const theme = useTheme()
  return <RouterLink to={to} style={{ color: theme.palette.primary.main, fontWeight: 600 }}>{children}</RouterLink>
}
