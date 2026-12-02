import React from 'react'
import SectionCard from '../ui/SectionCard'
import OrbitMap from './OrbitMap'
import TargetLock from './TargetLock'

/** Panel 02: the orbit map with the target lock readout of the selected game below it. */
export default function OrbitMapPanel({ missionGames, plan, selected, onSelect, launch, now, viewerId, friends }) {
  return (
    <SectionCard index="02" title="Orbit map" subtitle="Planets move to the gate as their reset nears" isList={false} empty={!selected} emptyText="Favourite a game, or play one, to put it on the map.">
      <OrbitMap missionGames={missionGames} plan={plan} selectedId={selected?.id} onSelect={onSelect} launch={launch} now={now} />
      {selected && <TargetLock key={selected.id} entry={selected} viewerId={viewerId} friends={friends} />}
    </SectionCard>
  )
}
