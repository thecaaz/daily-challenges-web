import React from 'react'
import { Tooltip } from '@mui/material'
import ExtensionIcon from '@mui/icons-material/Extension'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'

/** The extension (plays in the app) and landed (submitted today) marks after a game's name. */
export default function GameBadges({ isPlayableInApp, isLanded }) {
  return (
    <>
      {isPlayableInApp && (
        <Tooltip title="Playable in the app via the extension">
          <ExtensionIcon role="img" aria-label="Playable in the app" sx={{ fontSize: 15, color: 'info.main' }} />
        </Tooltip>
      )}
      {isLanded && (
        <Tooltip title="Landed: submitted today">
          <CheckCircleIcon role="img" aria-label="Submitted today" sx={{ fontSize: 15, color: 'success.main' }} />
        </Tooltip>
      )}
    </>
  )
}
