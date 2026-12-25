import React from 'react'
import { Box, Typography } from '@mui/material'
import FlagIcon from '@mui/icons-material/Flag'
import { useTheme } from '@mui/material/styles'
import { gameAccentColor } from '../../styles/tokens'
import { visuallyHiddenSx } from '../../styles/visuallyHidden'
import { monoSmallSx } from './missionStyles'

const PLANET_SIZE = 26
const SHIP_WIDTH = 18

const trackSx = { pt: 5.5, pb: 1.5, px: { xs: 0.5, sm: 2 }, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }
const routeSx = { position: 'absolute', top: PLANET_SIZE / 2 - 1, borderTop: '2px dashed', borderColor: 'divider' }
const stopsSx = { position: 'relative', display: 'grid', listStyle: 'none', m: 0, p: 0 }
const stopSx = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75, minWidth: 0, textAlign: 'center' }
const planetSx = { width: PLANET_SIZE, height: PLANET_SIZE, borderRadius: '50%', border: '3px solid', display: 'grid', placeItems: 'center', bgcolor: 'background.default' }
const nameSx = { maxWidth: '100%', fontSize: 13, fontWeight: 600, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', px: 0.25 }
const shipSx = {
  position: 'absolute',
  top: -36,
  width: SHIP_WIDTH,
  ml: `${-SHIP_WIDTH / 2}px`,
  color: 'primary.main',
  '@media (prefers-reduced-motion: no-preference)': { transition: 'left 1.1s cubic-bezier(.45, 0, .55, 1)' },
}

const STATUS = {
  landed: { text: 'Landed', color: 'success.main' },
  skipped: { text: 'Skipped', color: 'text.secondary' },
  current: { text: 'Now playing', color: 'primary.main' },
  next: { text: 'Up next', color: 'text.secondary' },
}

/**
 * The favourites player's queue as a flight path: a planet per game with the
 * ship over the current one, flags on those landed and faded ones skipped.
 * On phones only the current game is named.
 *
 * @param {{ queue: object[], outcomes: { isLanded: boolean }[] }} props
 */
export default function FlightPath({ queue, outcomes }) {
  const { palette } = useTheme()
  const currentIndex = outcomes.length
  const centerOf = index => `${((index + 0.5) / queue.length) * 100}%`

  return (
    <Box sx={trackSx}>
      <Box sx={{ position: 'relative' }}>
        <Box aria-hidden="true" sx={routeSx} style={{ left: centerOf(0), right: centerOf(0) }} />
        <Box component="svg" aria-hidden="true" viewBox="-9 -17 18 40" sx={shipSx} style={{ left: centerOf(currentIndex) }}>
          <path d="M0 -16 C8 -8 8 4 6 10 H-6 C-8 4 -8 -8 0 -16Z" fill="currentColor" />
        </Box>
        <Box component="ol" aria-label="Flight path" sx={stopsSx} style={{ gridTemplateColumns: `repeat(${queue.length}, minmax(0, 1fr))` }}>
          {queue.map((game, index) => (
            <Stop key={game.id} game={game} color={gameAccentColor(game.id, palette.mode)} status={statusOf(index, outcomes)} />
          ))}
        </Box>
      </Box>
    </Box>
  )
}

function Stop({ game, color, status }) {
  const isCurrent = status === 'current'
  const { text, color: textColor } = STATUS[status]
  const labelSx = isCurrent ? null : hiddenOnPhonesSx

  return (
    <Box component="li" aria-current={isCurrent ? 'step' : undefined} sx={{ ...stopSx, opacity: status === 'skipped' ? 0.55 : 1 }}>
      <Box aria-hidden="true" sx={planetSx} style={{ borderColor: color, boxShadow: isCurrent ? `0 0 14px ${color}` : 'none' }}>
        {status === 'landed' && <FlagIcon sx={{ fontSize: 15, color: 'success.main' }} />}
      </Box>
      <Typography component="span" sx={[nameSx, labelSx]}>{game.name}</Typography>
      <Typography component="span" sx={[monoSmallSx, { color: textColor }, labelSx]}>{text}</Typography>
    </Box>
  )
}

const hiddenOnPhonesSx = { '@media (max-width: 599.95px)': visuallyHiddenSx }

function statusOf(index, outcomes) {
  if (index < outcomes.length) return outcomes[index].isLanded ? 'landed' : 'skipped'
  return index === outcomes.length ? 'current' : 'next'
}
