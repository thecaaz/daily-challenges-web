import React from 'react'
import { Box } from '@mui/material'
import AppButton from './AppButton'
import { surfaceRadius } from '../../styles/tokens'

const PREVIEW_MAX_HEIGHT = 240
const previewSx = { display: 'block', maxWidth: '100%', maxHeight: PREVIEW_MAX_HEIGHT, objectFit: 'contain', borderRadius: surfaceRadius.item, border: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }

export default function ImagePreview({ previewUrl, onRemove }) {
  if (!previewUrl) return null

  return (
    <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5 }}>
      <Box component="img" src={previewUrl} alt="preview" sx={previewSx} />
      <AppButton variant="text" onClick={onRemove} size="small">Remove</AppButton>
    </Box>
  )
}
