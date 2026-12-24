import React from 'react'
import { Box, Typography, CircularProgress, Button } from '@mui/material'
import LinkOffIcon from '@mui/icons-material/LinkOff'
import { useParams, useNavigate } from 'react-router-dom'
import useJoinLeague from '../hooks/useJoinLeague'
import PageHeader from '../components/ui/PageHeader'
import { cardHeadingSx, iconTileSx } from '../components/Friends/socialStyles'
import ConsolePanel from '../components/ui/ConsolePanel'

const statusCardSx = { maxWidth: 480, p: { xs: 3, sm: 4 }, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, textAlign: 'center' }

export default function LeagueJoin() {
  const { token } = useParams()
  const navigate = useNavigate()
  const { hasFailed } = useJoinLeague(token)

  return (
    <Box>
      <PageHeader eyebrow="Leagues" title="Join a league" />
      <ConsolePanel sx={statusCardSx}>
        {hasFailed ? <JoinFailed onBack={() => navigate('/leagues')} /> : <Joining />}
      </ConsolePanel>
    </Box>
  )
}

function Joining() {
  return (
    <>
      <CircularProgress />
      <Typography>Joining league…</Typography>
    </>
  )
}

function JoinFailed({ onBack }) {
  return (
    <>
      <Box sx={iconTileSx('error', 48)}><LinkOffIcon /></Box>
      <Typography component="h2" sx={{ ...cardHeadingSx, fontSize: 22 }}>Could not join league.</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>The invite link may be invalid or expired.</Typography>
      <Button variant="contained" onClick={onBack} sx={{ mt: 1 }}>
        My Leagues
      </Button>
    </>
  )
}
