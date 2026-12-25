import React from 'react'
import AppButton from './AppButton'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import usePlayTarget from '../../hooks/usePlayTarget'

/**
 * Plays a game: links into the in-app Play flow only when an extension
 * adapter is known to exist for it, otherwise opens the game's URL in a new
 * tab. Pass `adapter` when it is already known (null for "none"); without it
 * the extension is asked, and asked again when its adapters change.
 */
export default function PlayButton({ game, adapter, children, ...buttonProps }) {
  const target = usePlayTarget(game, adapter)

  if (!target) return null

  return (
    <AppButton {...target.link} variant="outlined" size="small" color="primary" endIcon={<OpenInNewIcon />} {...buttonProps}>
      {children || 'Play'}
    </AppButton>
  )
}
