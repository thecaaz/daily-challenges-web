import React from 'react'
import { Box } from '@mui/material'
import GameRow from './GameRow'
import FriendActivityRow from './FriendActivityRow'
import SectionCard from '../ui/SectionCard'

const playersTodayLabel = count => `${count} player${count !== 1 ? 's' : ''} today`

/** Active Today and Friends' Activity, side by side from tablet width up. */
export default function DashboardSections({ summary }) {
  const { recentGames, friendActivity, friends } = summary
  const friendActivityEmptyText = friends.length === 0
    ? "Add friends to see what they're playing."
    : 'No friend activity in the last 7 days.'

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}>
      <SectionCard title="Active Today" subtitle="games with scores today" empty={recentGames.length === 0} emptyText="No games have submissions today yet.">
        {recentGames.map(activity => (
          <GameRow key={activity.game.id} game={activity.game} caption={playersTodayLabel(activity.todayCount)} />
        ))}
      </SectionCard>

      <SectionCard title="Friends' Activity" subtitle="who played what" empty={friendActivity.length === 0} emptyText={friendActivityEmptyText}>
        {friendActivity.map(activity => (
          <FriendActivityRow key={activity.gameId} activity={activity} />
        ))}
      </SectionCard>
    </Box>
  )
}
