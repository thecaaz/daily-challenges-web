import React, { Suspense, lazy, useState } from 'react'
import { Chip, Tooltip } from '@mui/material'
import useReleaseInfo from '../hooks/useReleaseInfo'
import { monoFont } from '../styles/tokens'

/** The changelog renders markdown, so it (and the markdown parser) loads only when it is opened. */
const ChangelogDialog = lazy(() => import('./ChangelogDialog'))

export default function VersionBadge() {
  const info = useReleaseInfo()
  const [open, setOpen] = useState(false)

  if (!info || !info.version) return null

  const labelBase = info.version
  const label = labelBase?.toString().startsWith('v') ? labelBase : `v${labelBase}`
  const raw = info.rawVersion || info.version

  return (
    <>
      <Tooltip title={raw} arrow>
        <Chip
          label={label}
          size="small"
          clickable
          onClick={() => setOpen(true)}
          sx={{ ml: 1, height: 30, borderRadius: 0, fontFamily: monoFont, fontSize: 11, color: 'text.secondary', bgcolor: 'transparent', border: '1px dashed', borderColor: 'divider', boxShadow: 'none', '&:hover': { color: 'text.primary' } }}
        />
      </Tooltip>
      {open && (
        <Suspense fallback={null}>
          <ChangelogDialog onClose={() => setOpen(false)} version={labelBase} rawVersion={raw} />
        </Suspense>
      )}
    </>
  )
}
