import React from 'react'
import ChangelogModal from './ChangelogModal'
import useChangelog from '../hooks/useChangelog'

/** The open changelog: loads the markdown, then shows it. Mounted only while the dialog is open. */
export default function ChangelogDialog({ onClose, version, rawVersion }) {
  const { changelog, loading } = useChangelog()
  return <ChangelogModal open onClose={onClose} version={version} rawVersion={rawVersion} changelog={changelog} loading={loading} />
}
