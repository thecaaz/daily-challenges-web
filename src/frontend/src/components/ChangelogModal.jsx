import React from 'react'
import { Dialog, DialogContent, Typography, Box } from '@mui/material'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Loading from './ui/Loading'
import DialogHeader from './ui/DialogHeader'
import tokens from '../styles/tokens'

const BALOO = "'Baloo 2', 'Poppins', sans-serif"

/**
 * The release notes as a list of versions. semantic-release links each
 * version heading to its diff, so a heading with a link is a version (in
 * Baloo, its date muted beside it); other headings ("Features", "Bug Fixes")
 * are small eyebrows above muted bullet lists.
 */
const changelogSx = theme => ({
  typography: 'body2',
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
  '& h1, & h2, & h3, & h4': { fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'text.secondary', mt: 1.5, mb: 0.5 },
  '& :is(h1, h2, h3):has(> a)': { fontFamily: BALOO, fontWeight: 800, fontSize: 18, letterSpacing: 0, textTransform: 'none', lineHeight: 1.2, mt: 3 },
  '& :is(h1, h2, h3) > a': { color: 'text.primary', textDecoration: 'none', mr: 0.5 },
  '& > :first-child': { mt: 0 },
  '& p': { mb: 1 },
  '& a': { color: theme.palette.primary.dark },
  '& ul, & ol': { pl: 2.25, mt: 0.5, mb: 1, color: 'text.secondary', fontSize: 14 },
  '& li + li': { mt: 0.25 },
  '& pre': {
    backgroundColor: tokens(theme.palette.mode).codeBackground,
    padding: theme.spacing(1),
    borderRadius: '12px',
    overflow: 'auto',
    fontFamily: 'monospace',
    fontSize: '0.9rem',
    mb: 1,
  },
  '& code': { fontFamily: 'monospace', fontSize: '0.9rem' },
})

export default function ChangelogModal({ open, onClose, version, rawVersion, changelog, loading = false }) {
  const hasFullVersion = rawVersion && rawVersion !== version

  return (
    <Dialog open={!!open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogHeader
        title={version ? `Changelog — ${version}` : 'Changelog'}
        subtitle={hasFullVersion ? `Full: ${rawVersion}` : 'What\'s new in Daily Challenges'}
        onClose={onClose}
        closeLabel="Close changelog"
      />
      <DialogContent sx={{ px: 3, pt: 1, pb: 3 }}>
        {loading && <Loading />}
        {!loading && changelog && (
          <Box sx={changelogSx}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{changelog}</ReactMarkdown>
          </Box>
        )}
        {!loading && !changelog && (
          <Typography sx={{ color: 'text.secondary' }}>No changelog available.</Typography>
        )}
      </DialogContent>
    </Dialog>
  )
}
