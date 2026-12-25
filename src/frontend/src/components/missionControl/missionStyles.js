import { monoFont } from '../../styles/tokens'

/** With less time than this before the reset, a game to play is shown as urgent. */
export const URGENT_MS = 3 * 60 * 60 * 1000

export const monoLabelSx = { fontFamily: monoFont, fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary' }
export const monoSmallSx = { fontFamily: monoFont, fontSize: 11, color: 'text.secondary' }
export const tMinusSx = { fontFamily: monoFont, fontWeight: 700, fontSize: 18, fontVariantNumeric: 'tabular-nums', color: 'text.primary' }

/** A text link in a list row, tall enough to hit with a finger. */
export const rowLinkSx = { display: 'inline-flex', alignItems: 'center', minHeight: 24, fontWeight: 600, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }
