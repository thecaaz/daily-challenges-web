/**
 * MUI component style overrides, grouped by component. They follow the
 * Refined design: solid pill buttons, bordered surfaces with 24px corners,
 * soft accent tints for selection and hover.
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
        border: 0,
        boxShadow: `inset 0 0 0 1.5px ${tokens.lineStrong}`,
        color: tokens.ink,
        '&:hover': { border: 0, background: tokens.surface2, boxShadow: `inset 0 0 0 1.5px ${tokens.accent}` },
        '&.Mui-disabled': { border: 0, color: tokens.muted, boxShadow: `inset 0 0 0 1.5px ${tokens.line}` },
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
          borderRadius: 999,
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
        root: { '&:hover': { background: tokens.surface2 } },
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
          borderRadius: 24,
          boxShadow: tokens.shadowCard,
          border: `1px solid ${tokens.line}`,
          transition: 'transform 150ms ease, box-shadow 150ms ease',
          '&:hover': { transform: 'translateY(-3px)', boxShadow: tokens.shadowPop },
        },
      },
    },

    MuiCardActionArea: {
      styleOverrides: {
        root: {
          borderRadius: 24,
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
          borderRadius: 24,
          background: tokens.surface,
          backgroundImage: 'none',
          boxShadow: tokens.shadowCard,
        },
        elevation0: { boxShadow: 'none', border: `1px solid ${tokens.line}` },
        outlined: { borderColor: tokens.line },
      },
    },

    MuiPopover: {
      styleOverrides: {
        paper: { borderRadius: 18, border: `1px solid ${tokens.line}`, boxShadow: tokens.shadowPop },
      },
    },
  }
}

function outlinedInputRoot({ tokens, colors }) {
  return {
    borderRadius: 12,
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
          borderRadius: 999,
          fontWeight: 600,
          variants: [
            {
              props: { variant: 'filled', color: 'default' },
              style: { background: tokens.surface2, boxShadow: `inset 0 0 0 1px ${tokens.line}`, color: tokens.ink },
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
        paper: { borderRadius: 24, border: 0, background: tokens.surface, boxShadow: tokens.shadowPop },
      },
    },

    MuiBackdrop: {
      styleOverrides: {
        root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgba(20,8,20,0.55)' } },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: '1.6rem', lineHeight: 1.2 },
      },
    },
  }
}

function tooltipOverrides({ tokens }) {
  return {
    MuiTooltip: {
      styleOverrides: {
        tooltip: { borderRadius: 8, fontSize: '0.75rem', fontWeight: 500, background: tokens.ink, color: tokens.bg1 },
        arrow: { color: tokens.ink },
      },
    },
  }
}

function selectOverrides() {
  return {
    MuiSelect: {
      styleOverrides: {
        root: { borderRadius: 12 },
      },
    },
  }
}

function menuOverrides({ tokens }) {
  return {
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: 16, background: tokens.surface, border: `1px solid ${tokens.line}`, boxShadow: tokens.shadowPop, padding: '4px 0' },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          color: tokens.ink,
          borderRadius: 8,
          margin: '0 4px',
          paddingTop: 8,
          paddingBottom: 8,
          '&.Mui-selected': { backgroundColor: tokens.accentSoft },
          '&:hover': { backgroundColor: tokens.surface2 },
        },
      },
    },
  }
}

function tableOverrides({ tokens }) {
  return {
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${tokens.line}` },
        head: {
          fontWeight: 600,
          fontSize: '0.75rem',
          letterSpacing: '0.06em',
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
          '&:hover': { background: tokens.surface2 },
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
        root: { borderRadius: 999, height: 8, background: tokens.track },
        bar: { borderRadius: 999, background: tokens.accent },
      },
    },
  }
}

function alertOverrides() {
  return {
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 14, fontWeight: 500, boxShadow: 'none' },
      },
    },
  }
}

function tabsOverrides({ tokens }) {
  return {
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: 3, background: tokens.accent },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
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
          borderRadius: 12,
          '&:hover': { background: tokens.surface2 },
          '&.Mui-selected, &.Mui-selected:hover': { background: tokens.accentSoft, color: tokens.accentInk },
        },
      },
    },
  }
}

function drawerOverrides() {
  return {
    MuiDrawer: {
      styleOverrides: {
        paper: { borderRadius: '0 24px 24px 0', border: 0 },
      },
    },
  }
}
