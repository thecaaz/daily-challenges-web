import React from 'react'
import { Box, Button, CircularProgress } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import useRequireAuth from '../hooks/useRequireAuth'
import useLeagues from '../hooks/useLeagues'
import useCreateLeague from '../hooks/useCreateLeague'
import useLeagueInvitationResponse from '../hooks/useLeagueInvitationResponse'
import PageHeader from '../components/ui/PageHeader'
import PendingInvitationsList from '../components/Leagues/PendingInvitationsList'
import LeagueList from '../components/Leagues/LeagueList'
import CreateLeagueDialog from '../components/Leagues/CreateLeagueDialog'
import { columnSx } from '../components/Friends/socialStyles'

export default function Leagues() {
  const { user } = useRequireAuth()
  const { leagues, pendingInvitations, loading, refresh } = useLeagues()
  const createLeague = useCreateLeague()
  const invitationResponse = useLeagueInvitationResponse(refresh)

  const hasPendingInvitations = pendingInvitations.length > 0
  const newLeagueButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={createLeague.open}>
      New League
    </Button>
  )

  return (
    <Box>
      <PageHeader eyebrow="Social" title="Leagues" subtitle="Private leaderboards for you and your crew." actions={newLeagueButton} />
      {loading
        ? <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}><CircularProgress /></Box>
        : (
          <Box sx={columnSx}>
            {hasPendingInvitations && <PendingInvitationsList invitations={pendingInvitations} response={invitationResponse} />}
            <LeagueList leagues={leagues} currentUserId={user?.id} />
          </Box>
        )}
      <CreateLeagueDialog createLeague={createLeague} />
    </Box>
  )
}
