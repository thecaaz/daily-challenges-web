import React, { useMemo } from 'react'
import { Box, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import GamePlate from '../ui/GamePlate'
import FavoriteButton from '../ui/FavoriteButton'
import PlayButton from '../ui/PlayButton'
import GameBadges from './GameBadges'
import RuleNote from './RuleNote'
import RankReadout from './RankReadout'
import useAdapter from '../../hooks/useAdapter'
import useNow from '../../hooks/useNow'
import useScoringDayTable from '../../hooks/useScoringDayTable'
import formatNumber from '../../utils/formatNumber'
import timeAgo from '../../utils/timeAgo'
import { viewerRowOf } from '../../utils/dayTable'
import { formatClock, formatHms, msUntilReset } from '../../utils/scoringWindow'
import { monoFont } from '../../styles/tokens'
import { monoLabelSx } from './missionStyles'

const SECOND_MS = 1000
const readoutSx = { border: '1px solid', borderColor: 'divider', px: 1.25, py: 1, minWidth: 0 }
const readoutValueSx = { fontFamily: monoFont, fontSize: 16, display: 'flex', alignItems: 'center', gap: 0.75, fontVariantNumeric: 'tabular-nums' }

/**
 * The game the map is locked on: its image, actions, four readouts (reset
 * in, reset at, rank or status, score or players) and today's friends on it.
 */
export default function TargetLock({ entry, viewerId, friends }) {
  const adapter = useAdapter(entry.game.url)
  const friendIds = useMemo(() => new Set(friends.map(friend => friend.userId)), [friends])
  const { table } = useScoringDayTable(entry.game, { viewerId, friendIds })
  const viewerRow = viewerRowOf(table.rows)
  const friendRows = table.rows.filter(row => row.isFriend)

  return (
    <Box aria-live="polite" sx={{ borderTop: '1px dashed', borderColor: 'divider', pt: 1.5, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'auto minmax(0, 1fr)' }, gap: '10px 14px', alignItems: 'start' }}>
      <GamePlate game={entry.game} width={168} height={61} radius={1.5} padding={0.75} alt={entry.game.name} />
      <Box sx={{ minWidth: 0 }}>
        <Typography component="p" sx={{ ...monoLabelSx, mb: 0.5 }}>Target lock</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
          <Typography component={Link} to={`/games/${entry.id}`} sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 24, lineHeight: 1, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
            {entry.game.name}
          </Typography>
          <GameBadges isPlayableInApp={Boolean(adapter)} isLanded={entry.isLanded} />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.75, flexWrap: 'wrap' }}>
          <FavoriteButton game={entry.game} activeIconSx={{ color: 'secondary.main' }} inactiveIconSx={{ color: 'text.secondary' }} />
          <PlayButton game={entry.game} adapter={adapter} variant="contained" sx={{ borderRadius: 999 }}>{entry.isLanded ? 'Play again' : 'Play'}</PlayButton>
          <RuleNote rankingMode={entry.game.rankingMode} />
        </Box>
      </Box>
      <Box sx={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' }, gap: 0.75 }}>
        <ResetInReadout window={entry.window} />
        <Readout label="Reset at">{formatClock(entry.window.end)}</Readout>
        <Readout label={entry.isLanded ? 'Your rank' : 'Status'}>{entry.isLanded ? <RankReadout rank={entry.rank} /> : 'Pending'}</Readout>
        <Readout label={entry.isLanded ? 'Score' : 'Players'}>{entry.isLanded ? formatNumber(viewerRow?.score ?? entry.rank?.score) || '–' : table.rows.length || entry.playerCount}</Readout>
      </Box>
      <Box sx={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 13, color: 'text.secondary' }}>
        {friendRows.length === 0
          ? <span>No friends on this planet yet today.</span>
          : friendRows.map(row => <FriendReading key={row.key} row={row} />)}
      </Box>
    </Box>
  )
}

function Readout({ label, children }) {
  return (
    <Box sx={readoutSx}>
      <Typography component="span" sx={{ ...monoLabelSx, fontSize: 10, display: 'block' }}>{label}</Typography>
      <Box sx={readoutValueSx}>{children}</Box>
    </Box>
  )
}

function ResetInReadout({ window }) {
  const now = useNow(SECOND_MS)
  return <Readout label="Reset in">{formatHms(msUntilReset(window, now))}</Readout>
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
