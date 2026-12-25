import React, { useId, useState } from 'react'
import { Box, Tab, Tabs } from '@mui/material'

const tabsSx = { minHeight: 44, mb: 1 }
const tabSx = { minHeight: 44 }

/**
 * The day's logs (ranks, friends' activity, active games) behind tabs, for
 * phones, where three more panels below each other would never be reached.
 *
 * @param {{ logs: { key: string, label: string, panel: React.ReactNode }[] }} props
 */
export default function LogTabs({ logs }) {
  const [openKey, setOpenKey] = useState(logs[0].key)
  const idPrefix = useId()
  const openLog = logs.find(log => log.key === openKey)

  return (
    <Box>
      <Tabs value={openKey} onChange={(_, key) => setOpenKey(key)} variant="fullWidth" aria-label="Today's logs" sx={tabsSx}>
        {logs.map(log => <Tab key={log.key} value={log.key} label={log.label} id={`${idPrefix}-${log.key}`} aria-controls={`${idPrefix}-panel`} sx={tabSx} />)}
      </Tabs>
      <Box role="tabpanel" id={`${idPrefix}-panel`} aria-labelledby={`${idPrefix}-${openKey}`}>{openLog.panel}</Box>
    </Box>
  )
}
