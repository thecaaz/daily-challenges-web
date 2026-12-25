import React from 'react'
import { Box } from '@mui/material'
import useImageBackdrop from '../../hooks/useImageBackdrop'
import imageUrl from '../../utils/imageUrl'
import { placeholderGradient } from '../../styles/tokens'

const PLACEHOLDER_OPACITY = 0.35
const placeholderIconSx = { display: 'inline-block', fontSize: 'min(55cqh, 30cqw)', lineHeight: 1 }

const plateSx = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  overflow: 'hidden',
  containerType: 'size',
  boxShadow: theme => `inset 0 0 0 1px ${theme.palette.divider}`,
  '& img': { display: 'block', maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' },
}

/**
 * A game's image, letterboxed inside a fixed-size plate whose background
 * matches the image's own edges (game logos have very different aspect
 * ratios). Without an image it shows a placeholder wash with the controller emoji.
 *
 * @param {{ game: { name: string, imageUrl?: string }, width: number|object, height: number|object,
 *   radius?: number, padding?: number, alt?: string }} props - `alt` defaults to '' (decorative).
 */
export default function GamePlate({ game, width, height, radius = 1, padding = 0.5, alt = '' }) {
  const { backdrop, handleLoad } = useImageBackdrop()
  const hasImage = Boolean(game?.imageUrl)

  return (
    <Box sx={{ ...plateSx, ...plateBackground(hasImage, backdrop), width, height, borderRadius: radius, p: padding }}>
      {hasImage
        ? <img src={imageUrl(game.imageUrl)} alt={alt} onLoad={handleLoad} decoding="async" />
        : <Box component="span" aria-hidden="true" sx={placeholderIconSx}>🎮</Box>}
    </Box>
  )
}

function plateBackground(hasImage, backdrop) {
  if (!hasImage) return { background: placeholderGradient(PLACEHOLDER_OPACITY) }
  return { bgcolor: backdrop ?? 'action.hover' }
}
