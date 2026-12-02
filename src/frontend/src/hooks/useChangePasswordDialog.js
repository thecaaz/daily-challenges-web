import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSnackbar } from '../contexts/SnackbarContext'
import { getApiErrorMessage } from '../utils/apiError'
import { isValidPasswordLength, PASSWORD_LENGTH_MESSAGE } from '../utils/credentialRules'

const EMPTY_FORM = { currentPassword: '', newPassword: '' }

/**
 * State of the "Change password" dialog for the logged-in user. Validation and API errors are shown in the
 * dialog; editing a field clears them.
 */
export default function useChangePasswordDialog() {
  const { changePassword } = useAuth()
  const { showSnackbar } = useSnackbar()
  const [isOpen, setIsOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const reset = nextIsOpen => {
    setIsOpen(nextIsOpen)
    setForm(EMPTY_FORM)
    setError('')
  }

  const setField = (field, value) => {
    setForm(previous => ({ ...previous, [field]: value }))
    setError('')
  }

  const submit = async () => {
    if (!isValidPasswordLength(form.newPassword)) {
      setError(PASSWORD_LENGTH_MESSAGE)
      return
    }
    setIsSaving(true)
    try {
      await changePassword(form.currentPassword, form.newPassword)
      showSnackbar('Password changed. Other devices were logged out.', 'success')
      reset(false)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to change password'))
    } finally {
      setIsSaving(false)
    }
  }

  return {
    isOpen,
    open: () => reset(true),
    close: () => reset(false),
    form,
    setField,
    error,
    isSaving,
    submit,
  }
}
