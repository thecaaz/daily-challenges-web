import { monoFont } from '../tokens'

/**
 * MUI component style overrides, grouped by component. They follow the
 * Mission Control design: square console panels with hairline gold (night)
 * or navy (day) lines, 4px buttons, monospace labels and a segmented gauge.
 *
 * @param {{ tokens: object, isDark: boolean, colors: object }} context
 *   design tokens, mode, and the mode colours from getModeColors
 */
export default function createComponentOverrides(context) {
  return {
    ...buttonOverrides(context),
    ...iconButtonOverrides(context),
    ...cardOverrides(context),
    ...paperOverrides(context),
    ...textFieldOverrides(context),
    ...chipOverrides(context),
    ...dialogOverrides(context),
    ...tooltipOverrides(context),
    ...selectOverrides(context),
    ...menuOverrides(context),
    ...tableOverrides(context),
    ...appBarOverrides(context),
    ...linearProgressOverrides(context),
    ...alertOverrides(context),
    ...tabsOverrides(context),
    ...listOverrides(context),
    ...drawerOverrides(context),
  }
}

const DISABLED_OPACITY = 0.45

/** MUI 9 has no variant-plus-colour override keys (containedPrimary, …); these match on both props instead. */
function buttonColorVariants({ tokens }) {
  return [
    {
      props: { variant: 'contained', color: 'primary' },
      style: {
        background: tokens.accent,
        color: tokens.onAccent,
        '&:hover': { background: tokens.accentInk },
        '&.Mui-disabled': { background: tokens.accent, color: tokens.onAccent, opacity: DISABLED_OPACITY },
      },
    },
    {
      props: { variant: 'contained', color: 'secondary' },
      style: {
        background: tokens.accent2,
        color: '#24192b',
        '&:hover': { background: '#ffe080' },
        '&.Mui-disabled': { background: tokens.accent2, color: '#24192b', opacity: DISABLED_OPACITY },
      },
    },
    {
      props: { variant: 'outlined', color: 'primary' },
      style: {
        border: `1px solid ${tokens.lineStrong}`,
        color: tokens.ink,
        '&:hover': { border: `1px solid ${tokens.gold}`, background: tokens.panelHead },
        '&.Mui-disabled': { border: `1px solid ${tokens.line}`, color: tokens.muted },
      },
    },
    {
      props: { variant: 'text', color: 'primary' },
      style: {
        color: tokens.accentInk,
        '&:hover': { background: tokens.accentSoft },
      },
    },
  ]
}

function buttonOverrides(context) {
  return {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 4,
          minHeight: 40,
          padding: '0 18px',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          variants: buttonColorVariants(context),
        },
        sizeSmall: { minHeight: 34, padding: '0 14px', fontSize: '0.8125rem' },
        sizeLarge: { minHeight: 48, padding: '0 24px' },
      },
    },
  }
}

function iconButtonOverrides({ tokens }) {
  return {
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 4, '&:hover': { background: tokens.panelHead } },
      },
    },
  }
}

function cardOverrides({ tokens }) {
  return {
    MuiCard: {
      styleOverrides: {
        root: {
          background: tokens.surface,
          borderRadius: 0,
          boxShadow: 'none',
          border: `1px solid ${tokens.line}`,
          transition: 'border-color 150ms ease',
          '&:hover': { borderColor: tokens.lineStrong },
        },
      },
    },

    MuiCardActionArea: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          '&:hover .MuiCardActionArea-focusHighlight': { opacity: 0 },
        },
      },
    },
  }
}

function paperOverrides({ tokens }) {
  return {
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          background: tokens.surface,
          backgroundImage: 'none',
          boxShadow: 'none',
        },
        elevation0: { boxShadow: 'none', border: `1px solid ${tokens.line}` },
        outlined: { borderColor: tokens.line },
      },
    },

    MuiPopover: {
      styleOverrides: {
        paper: { borderRadius: 4, border: `1px solid ${tokens.lineStrong}`, boxShadow: tokens.shadowPop },
      },
    },
  }
}

function outlinedInputRoot({ tokens, colors }) {
  return {
    borderRadius: 4,
    background: tokens.surface,
    '& fieldset': { borderColor: colors.inputBorder },
    '&:hover fieldset': { borderColor: tokens.accent },
    '&.Mui-focused fieldset': { borderColor: tokens.accent, borderWidth: 2 },
  }
}

function textFieldOverrides(context) {
  return {
    MuiTextField: {
      defaultProps: { variant: 'outlined', fullWidth: true },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': outlinedInputRoot(context),
          '& .MuiInputLabel-root.Mui-focused': { color: context.tokens.accentInk },
        },
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: outlinedInputRoot(context),
      },
    },
  }
}

function chipOverrides({ tokens }) {
  return {
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          fontWeight: 400,
          fontFamily: monoFont,
          fontSize: '0.72rem',
          letterSpacing: '0.04em',
          variants: [
            {
              props: { variant: 'filled', color: 'default' },
              style: { background: 'transparent', boxShadow: `inset 0 0 0 1px ${tokens.line}`, color: tokens.muted },
            },
          ],
        },
        outlined: { borderColor: tokens.lineStrong },
      },
    },
  }
}

function dialogOverrides({ tokens }) {
  return {
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 4, border: `1px solid ${tokens.lineStrong}`, background: tokens.surface, boxShadow: tokens.shadowPop },
      },
    },

    MuiBackdrop: {
      styleOverrides: {
        root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgba(3,3,10,0.7)' } },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: '1.5rem', lineHeight: 1.2 },
      },
    },
  }
}

function tooltipOverrides({ tokens }) {
  return {
    MuiTooltip: {
      styleOverrides: {
        tooltip: { borderRadius: 2, fontFamily: monoFont, fontSize: '0.72rem', fontWeight: 400, background: tokens.ink, color: tokens.bg1 },
        arrow: { color: tokens.ink },
      },
    },
  }
}

function selectOverrides() {
  return {
    MuiSelect: {
      styleOverrides: {
        root: { borderRadius: 4 },
      },
    },
  }
}

function menuOverrides({ tokens }) {
  return {
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: 4, background: tokens.surface, border: `1px solid ${tokens.lineStrong}`, boxShadow: tokens.shadowPop, padding: '4px 0' },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          color: tokens.ink,
          borderRadius: 2,
          margin: '0 4px',
          paddingTop: 8,
          paddingBottom: 8,
          '&.Mui-selected': { backgroundColor: tokens.goldSoft },
          '&:hover': { backgroundColor: tokens.panelHead },
        },
      },
    },
  }
}

function tableOverrides({ tokens }) {
  return {
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px dashed ${tokens.line}` },
        head: {
          fontFamily: monoFont,
          fontWeight: 400,
          fontSize: '0.6875rem',
          letterSpacing: '0.12em',
          borderBottom: `1px solid ${tokens.line}`,
          textTransform: 'uppercase',
          color: tokens.muted,
          background: 'transparent',
        },
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:last-child td, &:last-child th': { border: 0 },
          '&:hover': { background: tokens.panelHead },
        },
        head: { '&:hover': { background: 'transparent' } },
      },
    },
  }
}

function appBarOverrides({ colors }) {
  return {
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: colors.appBarBg,
          backdropFilter: 'blur(8px)',
          borderBottom: colors.appBarBorder,
          borderRadius: 0,
          boxShadow: 'none',
          color: colors.appBarColor,
        },
      },
    },
  }
}

function linearProgressOverrides({ tokens }) {
  return {
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 0, height: 10, background: `repeating-linear-gradient(90deg, ${tokens.track} 0 7px, transparent 7px 9px)` },
        bar: { borderRadius: 0, background: `repeating-linear-gradient(90deg, ${tokens.goldBar} 0 7px, transparent 7px 9px)` },
      },
    },
  }
}

function alertOverrides() {
  return {
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 2, fontWeight: 500, boxShadow: 'none', border: '1px solid currentColor' },
      },
    },
  }
}

function tabsOverrides({ tokens }) {
  return {
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 2, borderRadius: 0, background: tokens.gold },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'uppercase',
          fontFamily: monoFont,
          fontWeight: 400,
          fontSize: '0.75rem',
          letterSpacing: '0.08em',
          minHeight: 44,
          color: tokens.muted,
          '&.Mui-selected': { color: tokens.ink },
        },
      },
    },
  }
}

function listOverrides({ tokens }) {
  return {
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          '&:hover': { background: tokens.panelHead },
          '&.Mui-selected, &.Mui-selected:hover': { background: tokens.goldSoft, color: tokens.ink, boxShadow: `inset 2px 0 0 ${tokens.gold}` },
        },
      },
    },
  }
}

function drawerOverrides({ tokens }) {
  return {
    MuiDrawer: {
      styleOverrides: {
        paper: { borderRadius: 0, border: 0, borderRight: `1px solid ${tokens.lineStrong}`, background: tokens.surface },
      },
    },
  }
}
