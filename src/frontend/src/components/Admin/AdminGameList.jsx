import React from 'react'
import { IconButton, Typography, Box } from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import PlayButton from '../ui/PlayButton'
import AppButton from '../ui/AppButton'
import GamePlate from '../ui/GamePlate'
import SectionCard from '../ui/SectionCard'
import toLocalResetTime from '../../utils/toLocalResetTime'
import { surfaceRadius } from '../../styles/tokens'

const listSx = { listStyle: 'none', m: 0, p: 0 }
const rowSx = { p: 1, borderRadius: surfaceRadius.item, '& + &': { borderTop: '1px solid', borderColor: 'divider', borderRadius: 0 } }
const summarySx = { display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: { xs: 'wrap', sm: 'nowrap' } }
const actionsSx = { display: 'flex', alignItems: 'center', gap: 0.5, ml: { xs: 0, sm: 'auto' }, width: { xs: '100%', sm: 'auto' }, justifyContent: { xs: 'flex-end', sm: 'flex-start' } }
const plateSize = { width: { xs: 72, sm: 96 }, height: { xs: 28, sm: 34 } }

/**
 * The games an admin can edit, delete or moderate submissions for.
 * `renderDetails(game)` adds the panels open for a game (its edit form, its submissions) below it.
 */
export default function AdminGameList({ games, onEdit, onDelete, onManageSubmissions, renderDetails }) {
  return (
    <SectionCard
      title="Manage Games"
      subtitle={`${games.length} ${games.length === 1 ? 'game' : 'games'}`}
      empty={games.length === 0}
      emptyText="No games yet."
      isList={false}
    >
      <Box component="ul" sx={listSx}>
        {games.map(game => (
          <Box component="li" key={game.id} sx={rowSx}>
            <AdminGameSummary game={game} onEdit={onEdit} onDelete={onDelete} onManageSubmissions={onManageSubmissions} />
            {renderDetails?.(game)}
          </Box>
        ))}
      </Box>
    </SectionCard>
  )
}

function AdminGameSummary({ game, onEdit, onDelete, onManageSubmissions }) {
  return (
    <Box sx={summarySx}>
      <GamePlate game={game} {...plateSize} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{game.name}</Typography>
        {game.resetTime && (
          <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
            Resets at {toLocalResetTime(game.resetTime)} local ({game.resetTime} UTC)
          </Typography>
        )}
      </Box>
      <Box sx={actionsSx}>
        {game.url && <PlayButton game={game} />}
        <IconButton onClick={() => onEdit(game)} title="Edit" aria-label={`Edit ${game.name}`}><EditIcon fontSize="small" /></IconButton>
        <IconButton onClick={() => onDelete(game.id)} title="Delete" aria-label={`Delete ${game.name}`} sx={{ '&:hover': { color: 'error.main' } }}>
          <DeleteIcon fontSize="small" />
        </IconButton>
        <AppButton size="small" variant="outlined" onClick={() => onManageSubmissions(game.id)}>Manage Submissions</AppButton>
      </Box>
    </Box>
  )
}
