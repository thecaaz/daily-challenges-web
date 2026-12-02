import React, { useRef, useState } from 'react'
import { Box, Typography } from '@mui/material'
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import ImagePreview from '../ImagePreview'
import AppButton from '../AppButton'
import getTokens, { surfaceRadius } from '../../../styles/tokens'

const dropZoneSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.5,
  flexWrap: 'wrap',
  p: 1.5,
  borderRadius: surfaceRadius.item,
  border: '1.5px dashed',
  borderColor: theme => getTokens(theme.palette.mode).lineStrong,
}
const iconSx = { display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: '50%', bgcolor: 'primary.light', color: 'primary.dark', flexShrink: 0 }

/** Screenshot picker: a Browse button, the chosen file's name, the paste hint and a removable preview. */
export default function ImageUpload({ onFileChange, previewUrl, onRemove }) {
  const inputRef = useRef(null)
  const [fileName, setFileName] = useState('')

  const handleChange = (e) => {
    const file = e.target.files && e.target.files[0]
    setFileName(file ? file.name : '')
    if (onFileChange) onFileChange(e)
  }

  const resetInputSoTheSameFileFiresAgain = () => {
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleRemove = () => {
    resetInputSoTheSameFileFiresAgain()
    setFileName('')
    if (onRemove) onRemove()
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleChange} style={{ display: 'none' }} />
      <Box sx={dropZoneSx}>
        <Box sx={iconSx} aria-hidden="true"><AddPhotoAlternateIcon /></Box>
        <Box sx={{ flex: 1, minWidth: 160 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{previewUrl ? (fileName || 'Image attached.') : 'No file selected.'}</Typography>
          <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>You can paste an image from clipboard (Ctrl+V).</Typography>
        </Box>
        <AppButton size="small" variant="outlined" onClick={() => inputRef.current && inputRef.current.click()}>Browse</AppButton>
      </Box>
      {previewUrl && (
        <ImagePreview previewUrl={previewUrl} onRemove={handleRemove} />
      )}
    </div>
  )
}
