import React from 'react'
import { Box, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import GamePlate from '../ui/GamePlate'
import FavoriteButton from '../ui/FavoriteButton'
import PlayIconButton from '../ui/PlayIconButton'
import GameBadges from './GameBadges'
import useAdapter from '../../hooks/useAdapter'
import { leaderCrownColor } from '../../styles/tokens'
import { rowLinkSx } from './missionStyles'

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
 * The board's rows are roomy and take the map's `selection`: clicking one
 * locks the map on the game, pointing at one previews its planet. Log rows
 * are compact with a dashed rule between them.
 */
export default function MissionGameRow({ entry, detail, isCompact = false, selection }) {
  const adapter = useAdapter(entry.game.url)
  const isTarget = selection?.targetId === entry.id

  return (
    <Box component="li" {...(selection && selectionHandlers(entry.id, selection))} sx={[isCompact ? compactRowSx : rowSx, isTarget && selectedSx, Boolean(selection) && { cursor: 'pointer' }]}>
      <Box sx={{ gridArea: 'plate' }}>
        <GamePlate game={entry.game} width={isCompact ? 72 : { xs: 72, sm: 92 }} height={isCompact ? 26 : { xs: 26, sm: 34 }} />
      </Box>
      <Box sx={{ gridArea: 'main', display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap', minWidth: 0 }}>
        <Typography component={Link} to={`/games/${entry.id}`} sx={{ ...rowLinkSx, fontSize: 14 }}>
          {entry.game.name}
        </Typography>
        <GameBadges isPlayableInApp={Boolean(adapter)} isLanded={entry.isLanded} />
      </Box>
      <Box sx={{ gridArea: 'star' }}>
        <FavoriteButton game={entry.game} activeIconSx={{ color: leaderCrownColor }} inactiveIconSx={{ color: 'text.secondary' }} />
      </Box>
      <Box sx={{ gridArea: 'play' }}><PlayIconButton game={entry.game} adapter={adapter} /></Box>
      <Box sx={{ gridArea: 'detail', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
        {detail}
      </Box>
    </Box>
  )
}

function selectionHandlers(gameId, { onSelect, onPreview }) {
  return {
    onClick: event => {
      if (!event.target.closest('a, button')) onSelect(gameId)
    },
    onMouseEnter: () => onPreview(gameId),
    onMouseLeave: () => onPreview(null),
  }
}
