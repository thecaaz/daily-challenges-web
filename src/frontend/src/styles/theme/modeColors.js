/** Theme colours that differ between light and dark mode but aren't design tokens. */
export default function getModeColors(tokens, isDark) {
  return {
    cardBg: tokens.surface,
    paperBg: tokens.surface,
    textPrimary: tokens.ink,
    appBarBg: isDark ? 'rgba(33,26,38,0.92)' : 'rgba(255,255,255,0.92)',
    appBarBorder: `1px solid ${tokens.line}`,
    appBarColor: tokens.ink,
    inputBorder: tokens.lineStrong,
    tableHeadColor: tokens.muted,
  }
}

/** '#ff7ab6' -> '255, 122, 182', for use inside rgba(). */
export function hexToRgb(hex) {
  if (!hex) return '0,0,0'
  const rgb = parseInt(hex.replace('#', ''), 16)
  const red = (rgb >> 16) & 255
  const green = (rgb >> 8) & 255
  const blue = rgb & 255
  return `${red}, ${green}, ${blue}`
}
