import React from 'react'
import { Box, Typography } from '@mui/material'
import ImageNotSupportedIcon from '@mui/icons-material/ImageNotSupportedOutlined'
import getTokens, { surfaceRadius } from '../../styles/tokens'

const stageSx = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 1,
  p: 3,
  textAlign: 'center',
  color: 'text.secondary',
  borderRadius: surfaceRadius.tile,
  border: '1.5px dashed',
  borderColor: theme => getTokens(theme.palette.mode).lineStrong,
}

/** The empty, dashed stage shown where a screenshot would be. */
export default function NoScreenshot({ text, height }) {
  return (
    <Box sx={{ ...stageSx, height }}>
      <ImageNotSupportedIcon />
      <Typography variant="body2">{text}</Typography>
    </Box>
  )
}
