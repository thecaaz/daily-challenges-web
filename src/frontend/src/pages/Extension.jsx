import React from 'react'
import { Box, Chip, Typography } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import EXTENSION_UPDATES from '../../../extension/updates.json'
import useExtensionInstalled from '../hooks/useExtensionInstalled'
import PageHeader from '../components/ui/PageHeader'
import SectionCard from '../components/ui/SectionCard'
import ExtensionDownloadCard from '../components/Extension/ExtensionDownloadCard'
import ExtensionSteps from '../components/Extension/ExtensionSteps'

const FEATURES = [
  { title: 'Reads your score', text: 'Reads your score automatically from supported game pages' },
  { title: 'Captures the result', text: 'Captures a screenshot of your result for submission' },
  { title: 'Fills in the form', text: 'Pre-fills the submission form so you only need to confirm' },
]

const SUPPORTED_GAMES = ['TimeGuessr', 'MapTap', 'Cutle', 'BlindCut', 'MotionPath']

const sectionTitleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 21, mt: 3.5, mb: 1.5 }

/**
 * The released version is the one updates.json advertises (bumped only after
 * the signed XPI is deployed), not manifest.json, which may already be ahead
 * of the shipped /extension.xpi.
 */
export function releasedVersion(updates) {
  const addons = updates && updates.addons ? Object.values(updates.addons) : []
  const list = addons[0] && Array.isArray(addons[0].updates) ? addons[0].updates : []
  const last = list[list.length - 1]
  return last && typeof last.version === 'string' ? last.version : null
}

const RELEASED_VERSION = releasedVersion(EXTENSION_UPDATES)

export default function Extension() {
  const installed = useExtensionInstalled()

  return (
    <Box>
      <PageHeader
        eyebrow="ScoreBridge"
        title="Browser Extension"
        subtitle="Submit your scores without typing them."
        actions={installed && <Chip color="success" icon={<CheckCircleIcon />} label="Extension already installed" />}
      />
      <ExtensionDownloadCard releasedVersion={RELEASED_VERSION} />

      <Typography component="h2" sx={sectionTitleSx}>What it does</Typography>
      <ExtensionSteps steps={FEATURES} />

      <Box sx={{ mt: 3.5 }}>
        <SectionCard title="Supported games" subtitle={`${SUPPORTED_GAMES.length} games`} isList={false}>
          <Box component="ul" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, listStyle: 'none', m: 0, px: 0.5, pt: 0.5, pb: 1 }}>
            {SUPPORTED_GAMES.map(game => <li key={game}><Chip label={game} /></li>)}
          </Box>
        </SectionCard>
      </Box>
    </Box>
  )
}
