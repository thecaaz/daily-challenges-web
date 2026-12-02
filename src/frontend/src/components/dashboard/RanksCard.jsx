import React from 'react'
import RankRow from './RankRow'
import SectionCard from '../ui/SectionCard'

/** The viewer's rank in each game they played today. */
export default function RanksCard({ ranks, gameById }) {
  return (
    <SectionCard title="Your Ranks Today" empty={ranks.length === 0} emptyText="Play a game to see your ranks.">
      {ranks.map(rank => <RankRow key={rank.gameId} rank={rank} game={gameById.get(rank.gameId)} />)}
    </SectionCard>
  )
}
