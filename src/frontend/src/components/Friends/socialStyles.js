import { alpha } from '@mui/material/styles'
import { surfaceRadius } from '../../styles/tokens'

/** Shared looks of the social pages (friends, leagues, profiles), matching the dashboard cards. */
export const HEADING_FONT = "'Baloo 2', 'Poppins', sans-serif"

export const bigNumberSx = { fontFamily: HEADING_FONT, fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }

export const cardHeadingSx = { fontFamily: HEADING_FONT, fontWeight: 700, fontSize: 18, lineHeight: 1.2 }

export const plainListSx = { listStyle: 'none', m: 0, p: 0 }

/** Main column plus a 384px side column on wide screens; one column below. */
export const twoColumnLayoutSx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 384px' },
  gap: 2.5,
  alignItems: 'start',
}

export const columnSx = { display: 'flex', flexDirection: 'column', gap: 2.5, minWidth: 0 }

/** A grid of cards at least `minWidth` px wide, shrinking to one column on narrow screens. */
export function cardGridSx(minWidth) {
  return {
    display: 'grid',
    gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minWidth}px), 1fr))`,
    gap: 1.5,
  }
}

/** The viewer's own row, tinted like the dashboard's today's table. */
export const viewerTintSx = theme => ({ bgcolor: alpha(theme.palette.primary.main, 0.14) })

/** A square tile with an icon on a soft tint of a palette colour, like the dashboard stat tiles. */
export function iconTileSx(color = 'primary', size = 40) {
  return theme => ({
    width: size,
    height: size,
    borderRadius: surfaceRadius.item,
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    color: theme.palette[color].main,
    bgcolor: alpha(theme.palette[color].main, 0.16),
  })
}
