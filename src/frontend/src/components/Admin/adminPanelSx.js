import { surfaceRadius } from '../../styles/tokens'

/** A bordered panel that opens below a game in the admin game list (its edit form or submissions). */
export const adminPanelSx = { mt: 1.5, p: { xs: 1.5, sm: 2 }, border: '1px solid', borderColor: 'divider', borderRadius: surfaceRadius.tile, bgcolor: 'background.paper' }

export const adminPanelTitleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 18, lineHeight: 1.2, mb: 1.5 }
