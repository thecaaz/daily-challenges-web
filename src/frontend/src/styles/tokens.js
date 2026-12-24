// Design tokens: the single source for colours, radii and shadows.
// The MUI theme reads them directly; plain CSS (styles.css) reads them as CSS
// custom properties, injected by ThemeContext via MUI <GlobalStyles>.
const light = {
  bg1: '#e6eefa',
  bg2: '#eef4fc',
  surface: '#f7faff',
  surface2: '#edf3fc',
  ink: '#0f2a5c',
  muted: '#3f5784',
  line: 'rgba(15,42,92,0.22)',
  lineStrong: 'rgba(15,42,92,0.5)',
  dot: 'rgba(15,42,92,0.07)',
  panelHead: 'rgba(15,42,92,0.05)',
  track: 'rgba(15,42,92,0.12)',
  accent: '#c42a72',
  accentInk: '#a81f5f',
  accentSoft: 'rgba(196,42,114,0.12)',
  onAccent: '#ffffff',
  accent2: '#ffd34d',
  gold: '#8a5600',
  goldBar: '#f0a500',
  goldInk: '#8a5600',
  goldSoft: 'rgba(240,165,0,0.15)',
  success: '#0b7a52',
  successSoft: 'rgba(11,122,82,0.12)',
  ext: '#1f53b8',
  flame: '#b04f00',
  flameSoft: 'rgba(255,140,40,0.15)',
  danger: '#c62828',
  focus: '#c42a72',
  glass: 'rgba(255,255,255,0.6)',
  codeBackground: 'rgba(15,42,92,0.06)',
  radiusCard: '0px',
  radiusBtn: '4px',
  shadowCard: 'none',
  shadowPop: '0 20px 50px rgba(15,42,92,0.2)',
  sun: ['#fffbe8', '#ffd34d', '#ff9f1c'],
  sunInk: '#4a2a00',
}

/** Night: the console's dark mode, gold lines on deep space. */
const dark = {
  bg1: '#07070f',
  bg2: '#0b0a17',
  surface: '#0e0d1c',
  surface2: '#14122a',
  ink: '#f3eee2',
  muted: '#b4ab98',
  line: 'rgba(255,209,102,0.16)',
  lineStrong: 'rgba(255,209,102,0.4)',
  dot: 'rgba(255,209,102,0.045)',
  panelHead: 'rgba(255,209,102,0.06)',
  track: 'rgba(255,255,255,0.12)',
  accent: '#ff7ab6',
  accentInk: '#ff9cc9',
  accentSoft: 'rgba(255,122,182,0.14)',
  onAccent: '#2a0a1a',
  accent2: '#ffd166',
  gold: '#ffd166',
  goldBar: '#ffd166',
  goldInk: '#ffd166',
  goldSoft: 'rgba(255,209,102,0.14)',
  success: '#6ee7a8',
  successSoft: 'rgba(110,231,168,0.14)',
  ext: '#9ec2ff',
  flame: '#ffb057',
  flameSoft: 'rgba(255,145,60,0.16)',
  danger: '#ff6b6b',
  focus: '#ffd166',
  glass: 'rgba(255,255,255,0.04)',
  codeBackground: 'rgba(255,255,255,0.06)',
  radiusCard: '0px',
  radiusBtn: '4px',
  shadowCard: 'none',
  shadowPop: '0 24px 60px rgba(0,0,0,0.6)',
  sun: ['#fff6d8', '#ffd166', '#f29c38'],
  sunInk: '#3a2200',
}

/** Rounded display face for titles and big numbers. */
export const displayFont = "'Baloo 2', 'Poppins', sans-serif"

/** Monospace face for console labels, telemetry and countdowns. */
export const monoFont = "'Space Mono', ui-monospace, monospace"

/** Trophy colour of a scoring-day winner; the same in both modes. */
export const winnerGold = '#FFD700'

/** Medal colours of the higher achievement tiers; the same in both modes. */
export const medalColors = { gold: winnerGold, silver: '#C0C0C0' }

/** Corner radii: cards, stat tiles, tabs, list rows. Plain px so they don't scale with the theme's shape.borderRadius. */
export const surfaceRadius = { card: '0px', tile: '0px', tab: '0px', item: '2px' }

/** Podium badges of today's ranks (1st to 3rd) with dark numbers on them; the same in both modes. */
export const podiumColors = { 1: '#ffd166', 2: '#c9c9d3', 3: '#e9b48f', ink: '#24192b' }

/** The leader's ♛ and gold accents on text: darker gold in light mode so it reads on white. */
export const leaderCrownColor = theme => (theme.palette.mode === 'dark' ? podiumColors[1] : '#b07c00')

/**
 * One colour per game, picked by game id, for its dial arc, tab ring and
 * favourites segment. Dark mode uses lighter tints of the same hues.
 */
const gameAccentColors = {
  light: ['#d9443b', '#2f6fd6', '#c98a00', '#8a63d2', '#3f8f3a', '#c42a72', '#0b7a52', '#a05a2c'],
  dark: ['#ff7468', '#6aa8ff', '#ffc457', '#c8b5ff', '#7fd36b', '#ff7ab6', '#6ee7a8', '#e0a070'],
}

export function gameAccentColor(gameId, mode = 'light') {
  const colors = mode === 'dark' ? gameAccentColors.dark : gameAccentColors.light
  return colors[Math.abs(Number(gameId) || 0) % colors.length]
}

/**
 * Inline warning text (e.g. a score that is not a number). MUI's light-mode
 * warning.main, kept in dark mode too: the theme has no warning colour of its own.
 */
export const warningOrange = '#ed6c02'

/** Hover label and cursor of the small Recharts charts; the same in both modes. */
export const chartTooltip = {
  background: 'rgba(0,0,0,0.75)',
  text: '#fff',
  cursorFill: 'rgba(255,255,255,0.05)',
}


/** Neutral frame around screenshots and image previews; the same in both modes. */
export const imageFrame = {
  borderColor: '#ddd',
  background: '#fafafa',
}

/**
 * Diagonal accent-to-accent2 (pink to yellow) wash behind a game without an
 * image, at the given opacity (0–1); the same in both modes.
 */
export function placeholderGradient(opacity) {
  return `linear-gradient(135deg, rgba(255,122,182,${opacity}), rgba(255,209,102,${opacity}))`
}

export default function tokens(mode = 'light') {
  return mode === 'dark' ? dark : light
}

const CSS_VAR_NAMES = {
  bg1: '--bg-1',
  bg2: '--bg-2',
  surface: '--surface',
  surface2: '--surface-2',
  ink: '--ink',
  line: '--line',
  dot: '--dot',
  accent: '--accent',
  accentInk: '--accent-ink',
  accent2: '--accent-2',
  focus: '--focus',
  muted: '--muted',
  glass: '--glass',
  radiusCard: '--radius-card',
  radiusBtn: '--radius-btn',
  shadowCard: '--shadow-card',
  lineStrong: '--line-strong',
  gold: '--gold',
  panelHead: '--panel-head',
}

/** CSS custom properties (e.g. { '--bg-1': '#fff7f0' }) for a mode. */
export function cssVariables(mode = 'light') {
  const modeTokens = tokens(mode)
  return Object.fromEntries(Object.entries(CSS_VAR_NAMES).map(([key, name]) => [name, modeTokens[key]]))
}
