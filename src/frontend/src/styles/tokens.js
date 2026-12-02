// Design tokens: the single source for colours, radii and shadows.
// The MUI theme reads them directly; plain CSS (styles.css) reads them as CSS
// custom properties, injected by ThemeContext via MUI <GlobalStyles>.
const light = {
  bg1: '#fff7f0',
  bg2: '#fdf4f8',
  surface: '#ffffff',
  surface2: '#fdf4f8',
  ink: '#24192b',
  muted: '#6b6070',
  line: '#f0e4ea',
  lineStrong: '#e2d2db',
  dot: '#f3dce8',
  track: '#f4ebf0',
  accent: '#c92d75',
  accentInk: '#b0245f',
  accentSoft: '#fde3ee',
  onAccent: '#ffffff',
  accent2: '#ffd166',
  goldInk: '#8a5a00',
  goldSoft: '#fff3d0',
  success: '#0b7a6d',
  successSoft: '#e2f6f3',
  danger: '#c62828',
  focus: '#24192b',
  glass: 'rgba(255,255,255,0.6)',
  codeBackground: 'rgba(36,25,43,0.05)',
  radiusCard: '24px',
  radiusBtn: '999px',
  shadowCard: '0 10px 30px rgba(80,20,60,0.07)',
  shadowPop: '0 18px 50px rgba(60,10,40,0.18)',
}

/** Dark plum variant of the same palette, tuned for readable contrast. */
const dark = {
  bg1: '#151018',
  bg2: '#1b1420',
  surface: '#211a26',
  surface2: '#2a2130',
  ink: '#f7eef4',
  muted: '#bcaeb8',
  line: '#352a3b',
  lineStrong: '#4a3c50',
  dot: '#271d2c',
  track: '#2f2534',
  accent: '#ff6aa8',
  accentInk: '#ff8dbd',
  accentSoft: '#4a1f36',
  onAccent: '#1d0f18',
  accent2: '#ffd166',
  goldInk: '#ffd166',
  goldSoft: '#3d3018',
  success: '#4fd1bf',
  successSoft: '#173832',
  danger: '#ff6b6b',
  focus: '#ffd166',
  glass: 'rgba(255,255,255,0.04)',
  codeBackground: 'rgba(255,255,255,0.05)',
  radiusCard: '24px',
  radiusBtn: '999px',
  shadowCard: '0 10px 30px rgba(0,0,0,0.35)',
  shadowPop: '0 18px 50px rgba(0,0,0,0.6)',
}

/** Trophy colour of a scoring-day winner; the same in both modes. */
export const winnerGold = '#FFD700'

/** Medal colours of the higher achievement tiers; the same in both modes. */
export const medalColors = { gold: winnerGold, silver: '#C0C0C0' }

/** Corner radii: cards, stat tiles, tabs, list rows. Plain px so they don't scale with the theme's shape.borderRadius. */
export const surfaceRadius = { card: '24px', tile: '18px', tab: '16px', item: '12px' }

/** Podium badges of today's ranks (1st to 3rd) with dark numbers on them; the same in both modes. */
export const podiumColors = { 1: '#ffd166', 2: '#c9c9d3', 3: '#e9b48f', ink: '#24192b' }

/** The leader's ♛ and gold accents on text: darker gold in light mode so it reads on white. */
export const leaderCrownColor = theme => (theme.palette.mode === 'dark' ? podiumColors[1] : '#b07c00')

/**
 * One colour per game, picked by game id, for its dial arc, tab ring and
 * favourites segment. Dark mode uses lighter tints of the same hues.
 */
const gameAccentColors = {
  light: ['#d9443c', '#2f6fd6', '#b07c00', '#7f66e0', '#3f8a2c', '#c92d75', '#0b7a6d', '#a05a2c'],
  dark: ['#ff7a6e', '#6ea8ff', '#f0b93a', '#b3a2ff', '#7fcf5f', '#ff6aa8', '#4fd1bf', '#e0a070'],
}

export function gameAccentColor(gameId, mode = 'light') {
  const colors = mode === 'dark' ? gameAccentColors.dark : gameAccentColors.light
  return colors[Math.abs(Number(gameId) || 0) % colors.length]
}

/** Avatar colours of other players, picked by user id; white initials stay readable on each, in both modes. */
const playerAvatarColors = ['#7b4fd6', '#0f8577', '#b05c00', '#2f63c4', '#8a6d7b', '#9a3fb5', '#c0392b', '#3f7d20']

export function playerAvatarColor(userId) {
  return playerAvatarColors[Math.abs(Number(userId) || 0) % playerAvatarColors.length]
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

/** The app icon tile in the header; the same in both modes. */
export const brandIcon = {
  background: '#24192b',
  darkModeBackground: '#3a2a44',
  color: '#ffd166',
  shadow: '0 4px 12px rgba(36,25,43,0.25)',
}

/** The brand tile's background, lifted in dark mode so it stays visible on the dark app bar. */
export const brandTileBackground = theme => (theme.palette.mode === 'dark' ? brandIcon.darkModeBackground : brandIcon.background)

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
}

/** CSS custom properties (e.g. { '--bg-1': '#fff7f0' }) for a mode. */
export function cssVariables(mode = 'light') {
  const modeTokens = tokens(mode)
  return Object.fromEntries(Object.entries(CSS_VAR_NAMES).map(([key, name]) => [name, modeTokens[key]]))
}
