import React from 'react'
import { Box, Chip, Paper, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import GroupsIcon from '@mui/icons-material/Groups'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import ConsolePanel from '../ui/ConsolePanel'
import { surfaceRadius } from '../../styles/tokens'
import { cardGridSx, cardHeadingSx, iconTileSx, plainListSx } from '../Friends/socialStyles'

const leagueCardSx = {
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
  p: 2,
  height: '100%',
  borderRadius: surfaceRadius.tile,
  color: 'inherit',
  textDecoration: 'none',
  transition: 'border-color 150ms ease, background-color 150ms ease',
  '&:hover': { bgcolor: 'action.hover', borderColor: 'primary.main' },
}

function leagueSummary(league) {
  const memberLabel = `${league.memberCount} member${league.memberCount !== 1 ? 's' : ''}`
  return `${memberLabel} · Owner: ${league.ownerUsername}`
}

/** The user's leagues as cards, each linking to its detail page; owned ones get a chip. */
export default function LeagueList({ leagues, currentUserId }) {
  if (leagues.length === 0) {
    return (
      <ConsolePanel sx={{ p: 3, textAlign: 'center' }}>
        <Typography sx={{ color: 'text.secondary' }}>
          You are not in any leagues yet. Create one or ask a friend to invite you.
        </Typography>
      </ConsolePanel>
    )
  }

  const isOwnedByCurrentUser = league => currentUserId != null && league.ownerId === currentUserId

  return (
    <Box component="ul" aria-label="Your leagues" sx={{ ...plainListSx, ...cardGridSx(260) }}>
      {leagues.map(league => (
        <Box component="li" key={league.id} sx={{ minWidth: 0 }}>
          <LeagueCard league={league} isOwned={isOwnedByCurrentUser(league)} />
        </Box>
      ))}
    </Box>
  )
}

function LeagueCard({ league, isOwned }) {
  return (
    <Paper component={Link} to={`/leagues/${league.id}`} elevation={0} sx={leagueCardSx}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={iconTileSx(isOwned ? 'primary' : 'info', 44)}><GroupsIcon /></Box>
        <Box sx={{ flex: 1 }} />
        {isOwned && <Chip label="Owner" size="small" color="primary" sx={{ height: 22, fontSize: '0.7rem' }} />}
        <ChevronRightIcon sx={{ color: 'text.secondary' }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ ...cardHeadingSx, fontSize: 20 }} noWrap>{league.name}</Typography>
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>{leagueSummary(league)}</Typography>
      </Box>
    </Paper>
  )
}
