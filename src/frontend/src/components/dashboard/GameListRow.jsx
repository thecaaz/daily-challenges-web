import React from 'react'
import { Box, Typography, ListItem, Tooltip } from '@mui/material'
import ExtensionIcon from '@mui/icons-material/Extension'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { Link } from 'react-router-dom'
import FavoriteButton from '../ui/FavoriteButton'
import PlayIconButton from '../ui/PlayIconButton'
import useAdapter from '../../hooks/useAdapter'
import GamePlate from '../ui/GamePlate'

const rowSx = {
  py: 0.75,
  px: 1,
  borderRadius: 2,
  transition: 'background 0.15s',
  '&:hover': { bgcolor: 'action.hover' },
  gap: 1.5,
  alignItems: 'center',
}

/**
 * Dashboard list row for a game: its image plate (with an optional
 * `plateBadge` on its corner), linked name with extension and "submitted"
 * icons, `children` below the name, then favourite and play buttons.
 *
 * @param {{ game: { id, name, url, imageUrl, isFavorite, hasSubmittedForLatest },
 *   look: { titleMaxWidth: number, titleRowSx?: object }, plateBadge?: React.ReactNode }} props
 */
export default function GameListRow({ game, look, plateBadge, children }) {
  const adapter = useAdapter(game?.url)

  return (
    <ListItem disableGutters sx={rowSx}>
      <Box sx={{ position: 'relative', flexShrink: 0 }}>
        <GamePlate game={game} width={{ xs: 72, sm: 96 }} height={{ xs: 28, sm: 34 }} />
        {plateBadge && <Box sx={{ position: 'absolute', left: -6, top: -8 }}>{plateBadge}</Box>}
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ...look.titleRowSx }}>
          <Link to={`/games/${game.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600, maxWidth: look.titleMaxWidth }}>
              {game.name}
            </Typography>
          </Link>
          {adapter && (
            <Tooltip title="Playable in browser via extension">
              <ExtensionIcon sx={{ fontSize: 15, color: 'primary.main', flexShrink: 0 }} />
            </Tooltip>
          )}
          {game.hasSubmittedForLatest && (
            <Tooltip title="Already submitted today">
              <CheckCircleIcon sx={{ fontSize: 15, color: 'success.main', flexShrink: 0 }} />
            </Tooltip>
          )}
        </Box>
        {children}
      </Box>

      <FavoriteButton
        game={game}
        sx={{ p: 0.5 }}
        activeIconSx={{ color: 'warning.main' }}
        inactiveIconSx={{ color: 'text.secondary' }}
      />

      <PlayIconButton game={game} adapter={adapter} />
    </ListItem>
  )
}
