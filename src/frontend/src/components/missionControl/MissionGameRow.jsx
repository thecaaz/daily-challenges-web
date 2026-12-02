import React from 'react'
import { Box, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import GamePlate from '../ui/GamePlate'
import FavoriteButton from '../ui/FavoriteButton'
import PlayIconButton from '../ui/PlayIconButton'
import GameBadges from './GameBadges'
import useAdapter from '../../hooks/useAdapter'

const rowSx = {
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr) auto auto',
  gridTemplateAreas: '"plate main star play" "plate detail detail detail"',
  columnGap: 1,
  rowGap: 0.25,
  alignItems: 'center',
  p: 1,
  border: '1px solid transparent',
  listStyle: 'none',
  '&:hover': { borderColor: 'divider', bgcolor: 'action.hover' },
}

const compactRowSx = {
  ...rowSx,
  gridTemplateAreas: '"plate main star play" "plate detail star play"',
  p: '7px 4px',
  borderBottom: '1px dashed',
  borderBottomColor: 'divider',
  '&:last-of-type': { borderBottomColor: 'transparent' },
}

const selectedSx = { borderColor: 'secondary.main' }

/**
 * A game in a Mission Control list: plate, linked name with badges,
 * favourite star, square play button and a `detail` line (countdown, rank…).
 * The board's rows are roomy and selectable (`onSelect` locks the orbit map
 * on the game); log rows are `compact` with a dashed rule between them.
 */
export default function MissionGameRow({ entry, detail, isCompact = false, isSelected = false, onSelect }) {
  const adapter = useAdapter(entry.game.url)
  const handleClick = event => {
    if (!onSelect || event.target.closest('a, button')) return
    onSelect(entry.id)
  }

  return (
    <Box component="li" onClick={handleClick} sx={[isCompact ? compactRowSx : rowSx, isSelected && selectedSx, Boolean(onSelect) && { cursor: 'pointer' }]}>
      <Box sx={{ gridArea: 'plate' }}>
        <GamePlate game={entry.game} width={isCompact ? 72 : { xs: 72, sm: 92 }} height={isCompact ? 26 : { xs: 26, sm: 34 }} />
      </Box>
      <Box sx={{ gridArea: 'main', display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap', minWidth: 0 }}>
        <Typography component={Link} to={`/games/${entry.id}`} sx={{ fontWeight: 600, fontSize: 14, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
          {entry.game.name}
        </Typography>
        <GameBadges isPlayableInApp={Boolean(adapter)} isLanded={entry.isLanded} />
      </Box>
      <Box sx={{ gridArea: 'star' }}>
        <FavoriteButton game={entry.game} activeIconSx={{ color: 'secondary.main' }} inactiveIconSx={{ color: 'text.secondary' }} />
      </Box>
      <Box sx={{ gridArea: 'play' }}><PlayIconButton game={entry.game} adapter={adapter} /></Box>
      <Box sx={{ gridArea: 'detail', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
        {detail}
      </Box>
    </Box>
  )
}
