import React from 'react'
import { Box, Typography } from '@mui/material'
import ExtensionIcon from '@mui/icons-material/Extension'
import DownloadIcon from '@mui/icons-material/Download'
import AppButton from '../ui/AppButton'
import { surfaceRadius } from '../../styles/tokens'
import ConsolePanel from '../ui/ConsolePanel'

const DOWNLOAD_URL = '/extension.xpi'

const cardSx = { display: 'flex', gap: { xs: 2, sm: 3 }, flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, p: { xs: 2.5, sm: 3.5 } }
const iconTileSx = { width: 72, height: 72, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: surfaceRadius.item, bgcolor: 'primary.light', color: 'primary.dark', '& svg': { fontSize: 38 } }

/** What the extension is, with the Firefox download and the released version. */
export default function ExtensionDownloadCard({ releasedVersion }) {
  return (
    <ConsolePanel sx={cardSx}>
      <Box sx={iconTileSx} aria-hidden="true"><ExtensionIcon /></Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body1" sx={{ maxWidth: 720 }}>
          The <strong>DailyChallenges ScoreBridge</strong> Firefox extension bridges embedded game pages
          with the daily-challenges site. It reads your score directly from the game and captures a screenshot
          of the result, so you can submit without typing your score manually.
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mt: 2.5 }}>
          <AppButton href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" size="large" startIcon={<DownloadIcon />}>
            Download for Firefox
          </AppButton>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {releasedVersion && <>Version {releasedVersion} &mdash; </>}Firefox only
          </Typography>
        </Box>
      </Box>
    </ConsolePanel>
  )
}
