import React from 'react'
import { TextField, Box, Typography } from '@mui/material'
import AppButton from '../ui/AppButton'
import ImageUpload from '../ui/ImageUpload/ImageUpload'
import ResetTimeInput from './ResetTimeInput'
import RankingModeSelect from './RankingModeSelect'
import { adminPanelSx, adminPanelTitleSx } from './adminPanelSx'

const fieldGridSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }
const fullRowSx = { gridColumn: '1 / -1' }

/** Form for the game being edited. `editor` is the result of `useGameEditor`. */
export default function EditGameForm({ editor }) {
  const { editingGame: game, setField, save, cancel, image } = editor

  return (
    <Box sx={adminPanelSx}>
      <Typography component="h3" sx={adminPanelTitleSx}>Edit Game</Typography>
      <Box sx={fieldGridSx}>
        <TextField label="Name" value={game.name ?? ''} onChange={e => setField('name', e.target.value)} />
        <TextField label="URL" value={game.url ?? ''} onChange={e => setField('url', e.target.value)} type="url" helperText="Leave empty to remove the URL" />
        <TextField label="Description" value={game.description ?? ''} onChange={e => setField('description', e.target.value)} multiline rows={3} sx={fullRowSx} />
        <ResetTimeInput
          label="Reset time (your local time)"
          value={game.localResetTime}
          onChange={value => setField('localResetTime', value)}
        />
        <RankingModeSelect value={game.rankingMode ?? 'highest'} onChange={value => setField('rankingMode', value)} />
        <Box sx={fullRowSx}>
          <ImageUpload onFileChange={image.onFileChange} previewUrl={image.previewUrl} onRemove={image.clear} />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        <AppButton onClick={save}>Save</AppButton>
        <AppButton variant="outlined" onClick={cancel}>Cancel</AppButton>
      </Box>
    </Box>
  )
}
