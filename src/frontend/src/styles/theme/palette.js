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
      main: tokens.goldBar,
      light: tokens.goldSoft,
      dark: tokens.gold,
      contrastText: '#2b1d00',
    },
    info: { main: tokens.ext },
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
    warning: { main: tokens.flame },
  }
}
