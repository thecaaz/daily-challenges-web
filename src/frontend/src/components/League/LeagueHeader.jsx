import React from 'react'
import PageHeader from '../ui/PageHeader'

/** League name and summary line; `children` are the action buttons. */
export default function LeagueHeader({ league, children }) {
  const memberCount = league.memberCount ?? league.members?.length

  return (
    <PageHeader
      eyebrow="League"
      title={league.name}
      subtitle={`${memberCount} ${memberCount === 1 ? 'member' : 'members'} · Owner: ${league.ownerUsername}`}
      actions={children}
    />
  )
}
