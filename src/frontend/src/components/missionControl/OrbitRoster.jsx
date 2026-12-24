import React from 'react'
import { Box, ButtonBase } from '@mui/material'
import FlagIcon from '@mui/icons-material/Flag'
import { useTheme } from '@mui/material/styles'
import { gameAccentColor } from '../../styles/tokens'
import { formatHoursLeft } from '../../utils/scoringWindow'
import { monoSmallSx } from './missionStyles'

const listSx = { display: { xs: 'grid', sm: 'none' }, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.75, listStyle: 'none', m: 0, mb: 1.5, p: 0 }
const buttonSx = { width: '100%', minHeight: 40, px: 1, gap: 1, justifyContent: 'flex-start', textAlign: 'left', border: '1px solid', borderColor: 'divider', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 }
const targetSx = { borderColor: 'secondary.main' }
const nameSx = { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
const planetSx = { width: 12, height: 12, borderRadius: '50%', flexShrink: 0 }

/** The planets' names, colours and time left as buttons, for phones, where the map has no room for labels. */
export default function OrbitRoster({ missionGames, selection }) {
  const { palette } = useTheme()
  return (
    <Box component="ul" aria-label="Planets" sx={listSx}>
      {missionGames.map(entry => {
        const isTarget = entry.id === selection.targetId
        return (
          <li key={entry.id}>
            <ButtonBase aria-pressed={isTarget} onClick={() => selection.onSelect(entry.id)} sx={[buttonSx, isTarget && targetSx]}>
              <Box component="i" aria-hidden="true" sx={planetSx} style={{ backgroundColor: gameAccentColor(entry.id, palette.mode), opacity: entry.isLanded ? 0.45 : 1 }} />
              <Box component="span" sx={nameSx}>{entry.game.name}</Box>
              {entry.isLanded
                ? <FlagIcon role="img" aria-label="landed" sx={{ fontSize: 16, color: 'success.main' }} />
                : <Box component="small" sx={monoSmallSx}>{formatHoursLeft(entry.msLeft)}</Box>}
            </ButtonBase>
          </li>
        )
      })}
    </Box>
  )
}
