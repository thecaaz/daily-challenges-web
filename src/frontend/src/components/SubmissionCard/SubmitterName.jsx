import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Typography } from '@mui/material'
import stopCardNavigation from './stopCardNavigation'

const ANONYMOUS_NAME = 'Anonymous'
const ACTIVATION_KEYS = ['Enter', ' ']

const nameSx = { fontWeight: 600, lineHeight: 1.3, minWidth: 0 }
/** The padding makes the name tall enough to tap; the margin keeps the row's height. */
const profileLinkSx = { ...nameSx, py: '3px', my: '-3px', cursor: 'pointer', color: 'text.primary', '&:hover, &:focus-visible': { color: 'primary.main', textDecoration: 'underline' } }

/** Submitter name; links to the profile without triggering the card's own link. */
export default function SubmitterName({ submission }) {
  const navigate = useNavigate()
  const name = submission.username ?? ANONYMOUS_NAME

  if (!submission.userId) {
    return <Typography variant="body2" noWrap sx={nameSx}>{name}</Typography>
  }

  const openProfile = event => {
    stopCardNavigation(event)
    navigate(`/users/${submission.userId}`)
  }
  const handleKeyDown = event => {
    if (ACTIVATION_KEYS.includes(event.key)) openProfile(event)
  }

  return (
    <Typography
      component="span"
      variant="body2"
      noWrap
      sx={profileLinkSx}
      onClick={openProfile}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="link"
    >
      {name}
    </Typography>
  )
}
