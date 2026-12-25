import React from 'react'
import { IconButton, Tooltip } from '@mui/material'
import { Link } from 'react-router-dom'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import usePlayTarget from '../../hooks/usePlayTarget'

const buttonSx = { border: '1px solid', borderColor: 'text.secondary', borderRadius: '4px', width: 44, height: 44, flexShrink: 0 }
const inAppSx = { ...buttonSx, bgcolor: 'primary.main', borderColor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.dark' } }

/** The round, icon-only form of PlayButton for list rows: ▶ plays in the app, ↗ opens the game's site. */
export default function PlayIconButton({ game, adapter }) {
  const target = usePlayTarget(game, adapter)

  if (!target) return null

  const linkProps = target.isInApp ? { component: Link, ...target.link } : target.link
  const label = target.isInApp ? `Play ${game.name} in the app` : `Open ${game.name} in a new tab`

  return (
    <Tooltip title={target.isInApp ? 'Plays in the app via the extension' : 'Opens the game site'}>
      <IconButton {...linkProps} aria-label={label} size="small" sx={target.isInApp ? inAppSx : buttonSx}>
        {target.isInApp ? <PlayArrowIcon fontSize="small" /> : <OpenInNewIcon fontSize="small" />}
      </IconButton>
    </Tooltip>
  )
}
