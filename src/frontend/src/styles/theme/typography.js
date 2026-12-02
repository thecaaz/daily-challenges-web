import { monoFont } from '../tokens'

const HEADING_FONT = "'Baloo 2', 'Poppins', sans-serif"

export default function createTypography(tokens) {
  return {
    fontFamily: "'Poppins', 'Baloo 2', Roboto, Arial, sans-serif",
    h1: { fontFamily: HEADING_FONT, fontWeight: 800, fontSize: '2.5rem', letterSpacing: '-0.02em', lineHeight: 1.05 },
    h2: { fontFamily: HEADING_FONT, fontWeight: 800, fontSize: '2.2rem', letterSpacing: '-0.02em', lineHeight: 1.1 },
    h3: { fontFamily: HEADING_FONT, fontWeight: 800, fontSize: '1.9rem', lineHeight: 1.1 },
    h4: { fontFamily: HEADING_FONT, fontWeight: 800, fontSize: '1.7rem', lineHeight: 1.15 },
    h5: { fontFamily: HEADING_FONT, fontWeight: 700, fontSize: '1.4rem', lineHeight: 1.2 },
    h6: { fontFamily: HEADING_FONT, fontWeight: 700, fontSize: '1.3rem', lineHeight: 1.2 },
    overline: { fontFamily: monoFont, fontWeight: 400, fontSize: '0.6875rem', letterSpacing: '0.12em' },
    button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
    caption: { color: tokens.muted },
  }
}
