import { useEffect } from 'react'
import { useSnackbar } from '../../contexts/SnackbarContext'

const MESSAGE = "Couldn't open this. Check your connection, reload the page and try again."

/** Stands in for a dialog whose code could not be loaded: says so in a snackbar and closes again. */
export default function DialogLoadFailed({ onClose }) {
  const { showSnackbar } = useSnackbar()

  useEffect(() => {
    showSnackbar(MESSAGE, 'error')
    onClose()
  }, [showSnackbar, onClose])

  return null
}
