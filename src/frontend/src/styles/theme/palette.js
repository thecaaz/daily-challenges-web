export default function createPalette(mode, tokens) {
  return {
    mode,
    primary: {
      main: tokens.accent,
      light: tokens.accentSoft,
      dark: tokens.accentInk,
      contrastText: tokens.onAccent,
    },
    secondary: {
      main: tokens.accent2,
      light: '#ffe299',
      dark: '#c9a23d',
      contrastText: '#24192b',
    },
    background: {
      default: tokens.bg1,
      paper: tokens.surface,
    },
    text: {
      primary: tokens.ink,
      secondary: tokens.muted,
    },
    divider: tokens.line,
    error: { main: tokens.danger },
    success: { main: tokens.success },
    warning: { main: mode === 'dark' ? '#ffb347' : '#b85c00' },
  }
}
