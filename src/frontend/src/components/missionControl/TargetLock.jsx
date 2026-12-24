import React from 'react'
import { Box, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import AppButton from '../ui/AppButton'
import GamePlate from '../ui/GamePlate'
import FavoriteButton from '../ui/FavoriteButton'
import PlayButton from '../ui/PlayButton'
import GameBadges from './GameBadges'
import RuleNote from './RuleNote'
import RankReadout from './RankReadout'
import useAdapter from '../../hooks/useAdapter'
import useNow from '../../hooks/useNow'
import formatNumber from '../../utils/formatNumber'
import timeAgo from '../../utils/timeAgo'
import { viewerRowOf } from '../../utils/dayTable'
import { formatClock, formatHms, msUntilReset } from '../../utils/scoringWindow'
import { displayFont, leaderCrownColor, monoFont } from '../../styles/tokens'
import { monoLabelSx } from './missionStyles'

const SECOND_MS = 1000
const lockSx = { borderTop: '1px dashed', borderColor: 'divider', pt: 1.5, display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: '10px 14px', alignItems: 'start' }
const nameSx = { fontFamily: displayFont, fontWeight: 800, fontSize: 24, lineHeight: 1, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }
const actionsSx = { display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.75, flexWrap: 'wrap' }
const readoutsSx = { gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' }, gap: 0.75 }
const readoutSx = { border: '1px solid', borderColor: 'divider', px: 1.25, py: 1, minWidth: 0 }
const readoutValueSx = { fontFamily: monoFont, fontSize: 16, display: 'flex', alignItems: 'center', gap: 0.75, fontVariantNumeric: 'tabular-nums' }

/**
 * The game the map is locked on: its image, actions (play it, submit the
 * score), four readouts (reset in, reset at, rank or status, score or
 * players) and today's friends on it, from the game's day `table`.
 */
export default function TargetLock({ entry, table }) {
  const { game, isLanded } = entry
  const adapter = useAdapter(game.url)

  return (
    <Box aria-live="polite" sx={lockSx}>
      <GamePlate game={game} width={{ xs: 104, sm: 168 }} height={{ xs: 44, sm: 61 }} radius={1.5} padding={0.75} alt={game.name} />
      <Box sx={{ minWidth: 0 }}>
        <Typography component="p" sx={{ ...monoLabelSx, mb: 0.5 }}>Target lock</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
          <Typography component={Link} to={`/games/${entry.id}`} sx={nameSx}>{game.name}</Typography>
          <GameBadges isPlayableInApp={Boolean(adapter)} isLanded={isLanded} />
        </Box>
        <Box sx={actionsSx}>
          <FavoriteButton game={game} activeIconSx={{ color: leaderCrownColor }} inactiveIconSx={{ color: 'text.secondary' }} />
          <PlayButton game={game} adapter={adapter} variant="contained">{isLanded ? 'Play again' : 'Play'}</PlayButton>
          {!isLanded && <AppButton to={`/submit/${entry.id}`} variant="outlined" size="small">Submit score</AppButton>}
          <RuleNote rankingMode={game.rankingMode} />
        </Box>
      </Box>
      <Readouts entry={entry} table={table} />
      <FriendReadings rows={table.rows.filter(row => row.isFriend)} />
    </Box>
  )
}

function Readouts({ entry, table }) {
  const { window, rank, isLanded, playerCount } = entry
  return (
    <Box sx={readoutsSx}>
      <ResetInReadout window={window} />
      <Readout label="Reset at">{formatClock(window.end)}</Readout>
      <Readout label={isLanded ? 'Your rank' : 'Status'}>{isLanded ? <RankReadout rank={rank} /> : 'Pending'}</Readout>
      {isLanded
        ? <Readout label="Score">{formatNumber(viewerRowOf(table.rows)?.score ?? rank?.score) || '–'}</Readout>
        : <Readout label="Players">{table.rows.length || playerCount}</Readout>}
    </Box>
  )
}

function Readout({ label, children }) {
  return (
    <Box sx={readoutSx}>
      <Typography component="span" sx={{ ...monoLabelSx, display: 'block' }}>{label}</Typography>
      <Box sx={readoutValueSx}>{children}</Box>
    </Box>
  )
}

function ResetInReadout({ window }) {
  const now = useNow(SECOND_MS)
  return <Readout label="Reset in">{formatHms(msUntilReset(window, now))}</Readout>
}

function FriendReadings({ rows }) {
  return (
    <Box sx={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 13, color: 'text.secondary' }}>
      {rows.length === 0
        ? <span>No friends on this planet yet today.</span>
        : rows.map(row => <FriendReading key={row.key} row={row} />)}
    </Box>
  )
}

function FriendReading({ row }) {
  return (
    <span>
      {row.username}{' '}
      {row.score != null && <Box component="b" sx={{ color: 'text.primary', fontFamily: monoFont, fontWeight: 400 }}>{formatNumber(row.score)}</Box>}
      {' · '}{timeAgo(row.submittedAt)}
    </span>
  )
}
