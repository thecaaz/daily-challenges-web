const WIDE = '@media (min-width: 1320px)'
const MEDIUM = '@media (min-width: 900px)'

/** The console's panel grid: three columns on wide screens, two on tablets, one on phones. */
export const missionGridSx = {
  display: 'grid',
  gap: 2,
  alignItems: 'start',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gridTemplateAreas: '"map" "launch" "board" "reports" "comms" "traffic" "crew"',
  [MEDIUM]: {
    gridTemplateColumns: 'minmax(0, 1fr) 340px',
    gridTemplateAreas: '"map launch" "map crew" "board board" "reports comms" "traffic traffic"',
  },
  [WIDE]: {
    gridTemplateColumns: '380px minmax(0, 1fr) 330px',
    gridTemplateAreas: '"board map launch" "board map crew" "reports comms traffic"',
  },
}

export const area = name => ({ gridArea: name, minWidth: 0, alignSelf: 'stretch', display: 'flex', flexDirection: 'column', '& > *': { flex: 1 } })
