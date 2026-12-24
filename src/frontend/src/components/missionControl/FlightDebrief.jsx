import React from 'react'
import { Box, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import SectionCard from '../ui/SectionCard'
import AppButton from '../ui/AppButton'
import GamePlate from '../ui/GamePlate'
import formatNumber from '../../utils/formatNumber'
import { displayFont, monoFont } from '../../styles/tokens'
import { rowLinkSx } from './missionStyles'

const rowSx = { display: 'flex', alignItems: 'center', gap: 1.5, py: 1, borderBottom: '1px dashed', borderColor: 'divider' }
const outcomeSx = { ml: 'auto', fontFamily: monoFont, fontSize: 13 }

/**
 * How the favourites player's flight went, once the queue is through: each
 * game landed or skipped with its XP, and the way back.
 *
 * @param {{ queue: object[], outcomes: { isLanded: boolean, xpGain: number }[] }} props
 */
export default function FlightDebrief({ queue, outcomes }) {
  const landedCount = outcomes.filter(outcome => outcome.isLanded).length
  const xpGain = outcomes.reduce((sum, outcome) => sum + outcome.xpGain, 0)

  return (
    <SectionCard title="Debrief" subtitle={`${landedCount} of ${queue.length} landed`} isList={false} sx={{ maxWidth: 640 }}>
      <Typography component="h3" sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: 30, lineHeight: 1.1 }}>All done</Typography>
      <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>{describeFlight(landedCount, xpGain)}</Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, mb: 2, p: 0 }}>
        {queue.map((game, index) => <DebriefRow key={game.id} game={game} outcome={outcomes[index]} />)}
      </Box>
      <AppButton to="/" variant="contained">Back to Mission Control</AppButton>
    </SectionCard>
  )
}

function DebriefRow({ game, outcome }) {
  return (
    <Box component="li" sx={rowSx}>
      <GamePlate game={game} width={72} height={26} />
      <Typography component={Link} to={`/games/${game.id}`} sx={{ ...rowLinkSx, fontSize: 14 }}>{game.name}</Typography>
      <Box component="span" sx={{ ...outcomeSx, color: outcome.isLanded ? 'success.main' : 'text.secondary' }}>{describeOutcome(outcome)}</Box>
    </Box>
  )
}

function describeFlight(landedCount, xpGain) {
  if (landedCount === 0) return 'Nothing landed this time. Skipped games stay on the map until they reset.'
  return xpGain > 0 ? `You earned +${formatNumber(xpGain)} XP on this flight.` : 'Your scores are in.'
}

function describeOutcome({ isLanded, xpGain }) {
  if (!isLanded) return 'skipped'
  return xpGain > 0 ? `landed · +${formatNumber(xpGain)} XP` : 'landed'
}
