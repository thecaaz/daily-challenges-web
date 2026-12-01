import React, { Suspense, lazy, useState } from 'react'
import { Chip, Tooltip } from '@mui/material'
import useReleaseInfo from '../hooks/useReleaseInfo'
import { faintOutline } from '../styles/tokens'

/** The changelog renders markdown, so it (and the markdown parser) loads only when it is opened. */
const ChangelogModal = lazy(() => import('./ChangelogModal'))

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
          sx={{ ml: 1, bgcolor: 'transparent', border: faintOutline, color: 'inherit' }}
        />
      </Tooltip>
      {open && (
        <Suspense fallback={null}>
          <ChangelogModal open onClose={() => setOpen(false)} version={labelBase} rawVersion={raw} changelog={info.changelog} />
        </Suspense>
      )}
    </>
  )
}
