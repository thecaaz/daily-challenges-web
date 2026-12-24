import React from 'react'
import SectionCard from '../ui/SectionCard'
import OrbitMap from './OrbitMap'
import OrbitRoster from './OrbitRoster'
import TargetLock from './TargetLock'

/** Panel 02: the orbit map, on phones with the planets' names below it, and the target lock readout of the selected game. */
export default function OrbitMapPanel({ orbit, selection, target, table, mapRef }) {
  return (
    <SectionCard index="02" title="Orbit map" subtitle="Closest to the gate resets next" isList={false} empty={!target} emptyText="No games to put on the map yet.">
      <OrbitMap orbit={orbit} selection={selection} mapRef={mapRef} />
      <OrbitRoster missionGames={orbit.missionGames} selection={selection} />
      {target && <TargetLock key={target.id} entry={target} table={table} />}
    </SectionCard>
  )
}
