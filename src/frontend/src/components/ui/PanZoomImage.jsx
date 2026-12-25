import React from 'react'
import { Box, Typography } from '@mui/material'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import AppButton from './AppButton'
import usePanZoom from '../../hooks/usePanZoom'
import { surfaceRadius } from '../../styles/tokens'

const viewportSx = {
  width: '100%',
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: surfaceRadius.tile,
  overflow: 'hidden',
  position: 'relative',
  cursor: 'grab',
  bgcolor: 'action.hover',
  '&:active': { cursor: 'grabbing' },
}

/** Fitted into the viewport at first; zoom and pan move it with a transform. */
function imageStyle({ scale, offset }) {
  return {
    transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
    transformOrigin: 'center center',
    userSelect: 'none',
    pointerEvents: 'none',
    position: 'absolute',
    left: '50%',
    top: '50%',
    maxWidth: '100%',
    maxHeight: '100%',
    width: 'auto',
    height: 'auto',
    translate: '-50% -50%',
  }
}

/**
 * An image in a fixed-height viewport that zooms with the wheel and pans by
 * dragging. `height` takes any sx height, responsive objects included.
 */
export default function PanZoomImage({ src, alt, height = 500 }) {
  const { containerRef, scale, offset, reset } = usePanZoom()

  return (
    <Box>
      <Box ref={containerRef} sx={{ ...viewportSx, height }}>
        <img src={src} alt={alt} style={imageStyle({ scale, offset })} />
      </Box>
      <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Scroll to zoom, drag to pan</Typography>
        <AppButton size="small" variant="outlined" startIcon={<RestartAltIcon />} onClick={reset}>Reset View</AppButton>
      </Box>
    </Box>
  )
}
