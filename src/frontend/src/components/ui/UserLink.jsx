import React from 'react'
import { Box } from '@mui/material'
import { Link } from 'react-router-dom'

/** The padding makes a name in small type tall enough to tap; the margin keeps it from moving the text around it. */
const plainLinkSx = { display: 'inline-block', py: '3px', my: '-3px', textDecoration: 'none', color: 'inherit' }

/** Links to a user's profile, styled like the surrounding text. */
export default function UserLink({ userId, children }) {
  return <Box component={Link} to={`/users/${userId}`} sx={plainLinkSx}>{children}</Box>
}
