import { monoFont } from '../../styles/tokens'

export const orbitMapSx = theme => {
  const isDark = theme.palette.mode === 'dark'
  const gold = theme.palette.secondary.dark
  return {
    display: 'block',
    width: '100%',
    maxWidth: 640,
    mx: 'auto',
    aspectRatio: '800 / 832',
    overflow: 'visible',
    '& .orbit': { fill: 'none', stroke: isDark ? 'rgba(255,209,102,0.13)' : 'rgba(15,42,92,0.2)', strokeWidth: 1.2, strokeDasharray: '2 5' },
    '& .tick': { fontFamily: monoFont, fontSize: 13, fill: theme.palette.text.secondary },
    '& .gate': { fill: 'none', stroke: gold, strokeWidth: 3 },
    '& .gate-arrow': { fill: gold },
    '& .gate-label': { fontFamily: monoFont, fontSize: 13, letterSpacing: '0.2em', fontWeight: 700, fill: gold },
    '& .trail': { fill: 'none', strokeWidth: 3, opacity: 0.55, strokeLinecap: 'round' },
    '& .trail.landed': { strokeDasharray: '1 8', opacity: 0.5 },
    '& .sun-time': { fontFamily: monoFont, fontWeight: 700, fontSize: 22, fill: isDark ? '#3a2200' : '#4a2a00' },
    '& .planet': { cursor: 'pointer', outline: 'none' },
    '& .planet .halo': { fill: 'var(--planet)', opacity: 0.35 },
    '& .planet .rim': { fill: 'none', stroke: 'var(--planet)', strokeWidth: 3 },
    '& .planet .ring': { fill: 'none', stroke: 'var(--planet)', strokeWidth: 2.5, opacity: 0.85 },
    '& .planet .lock': { fill: 'none', stroke: gold, strokeWidth: 2.5, opacity: 0 },
    '& .planet.selected .lock, & .planet:focus-visible .lock': { opacity: 1 },
    '& .planet .flag-pole': { stroke: theme.palette.text.primary, strokeWidth: 2 },
    '& .planet .flag': { fill: theme.palette.success.main },
    '& .planet .label': {
      fontFamily: monoFont,
      fontSize: 14,
      fontWeight: 700,
      fill: theme.palette.text.primary,
      paintOrder: 'stroke',
      stroke: theme.palette.background.paper,
      strokeWidth: 5,
      strokeLinejoin: 'round',
    },
    '& .planet .label-status': { fontWeight: 400, fill: theme.palette.text.secondary },
    '& .ship-body': { fill: theme.palette.primary.main, stroke: theme.palette.text.primary, strokeWidth: 1.5 },
    '& .ship-flame': { fill: gold, opacity: 0.9 },
    [theme.breakpoints.down('sm')]: { '& .planet .label, & .tick': { display: 'none' } },
  }
}

export const countdownSx = theme => ({
  position: 'absolute',
  inset: 0,
  display: 'grid',
  placeItems: 'center',
  pointerEvents: 'none',
  fontFamily: monoFont,
  fontWeight: 700,
  fontSize: 'min(22vw, 150px)',
  color: theme.palette.secondary.dark,
  textShadow: '0 0 30px rgba(255,209,102,0.5)',
})
