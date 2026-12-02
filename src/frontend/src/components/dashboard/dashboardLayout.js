/** Main column and a 384px side column on wide screens; the side cards wrap below on smaller ones. */
export const dashboardLayoutSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 384px' },
  gap: 2.5,
  alignItems: 'start',
}

export const dashboardColumnSx = { display: 'flex', flexDirection: 'column', gap: 2.5, minWidth: 0 }

export const sideColumnSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', lg: '1fr' },
  gap: 2.5,
  alignItems: 'start',
  minWidth: 0,
  '& > :first-of-type': { gridColumn: { md: '1 / -1', lg: 'auto' } },
}
