import React from 'react'
import { Link } from 'react-router-dom'
import { Box, ButtonBase, Typography } from '@mui/material'
import PlayerAvatar from './ui/PlayerAvatar'
import useReleaseInfo from '../hooks/useReleaseInfo'
import { surfaceRadius } from '../styles/tokens'

const footerSx = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.25, mt: 1, px: 3, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }
const profileLinkSx = { display: 'flex', alignItems: 'center', gap: 1, minHeight: 44, color: 'inherit', textDecoration: 'none', fontSize: 14, fontWeight: 600, borderRadius: surfaceRadius.item, '&:hover': { textDecoration: 'underline' } }
const versionButtonSx = { minHeight: 32, px: 1.25, borderRadius: 999, fontSize: 12, fontWeight: 600, color: 'text.secondary', bgcolor: 'action.hover', '&:hover': { color: 'text.primary' } }

/** `v` + the release version, unless it already starts with one. */
export function versionLabel(version) {
  const text = String(version)
  return text.startsWith('v') ? text : `v${text}`
}

/**
 * The bottom of the navigation drawer: the viewer's profile link and the
 * running version, which opens the changelog via `onOpenChangelog(releaseInfo)`.
 */
export default function NavDrawerFooter({ user, onOpenChangelog }) {
  const releaseInfo = useReleaseInfo()
  const hasVersion = Boolean(releaseInfo?.version)
  if (!user && !hasVersion) return null

  return (
    <Box sx={footerSx}>
      {user && (
        <Box component={Link} to={`/users/${user.id}`} sx={profileLinkSx}>
          <PlayerAvatar userId={user.id} username={user.username} size={30} />
          {user.username} · profile
        </Box>
      )}
      {hasVersion && (
        <ButtonBase onClick={() => onOpenChangelog(releaseInfo)} sx={versionButtonSx}>
          <Typography component="span" variant="caption" sx={{ fontWeight: 600 }}>{versionLabel(releaseInfo.version)} · What's new</Typography>
        </ButtonBase>
      )}
    </Box>
  )
}
