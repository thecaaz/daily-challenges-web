import React, { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { Link } from 'react-router-dom'
import PlayerAvatar from '../../ui/PlayerAvatar'
import RankMedal, { isOnPodium } from '../../ui/RankMedal'
import formatNumber from '../../../utils/formatNumber'
import { countPlayers, viewerRowOf } from '../../../utils/dayTable'
import { formatClock, formatTimeLeft, msUntilReset } from '../../../utils/scoringWindow'
import { surfaceRadius, leaderCrownColor } from '../../../styles/tokens'

const COLLAPSED_ROWS = 8

const rowSx = {
  display: 'grid',
  gridTemplateColumns: '30px 32px minmax(0, 1fr) auto',
  gap: 1.25,
  alignItems: 'center',
  px: 1,
  py: 0.75,
  borderRadius: surfaceRadius.item,
  fontSize: 13,
  '& + &': { borderTop: '1px solid', borderColor: 'divider' },
}

const viewerRowSx = theme => ({ bgcolor: alpha(theme.palette.primary.main, 0.14), borderColor: 'transparent !important' })

/**
 * Today's players of the game, best first once scores are visible (by time
 * played while they are hidden). Shows the first rows plus the viewer's,
 * with a toggle for the rest; the viewer gets a placeholder row before playing.
 */
export default function DayTable({ game, window, table, scoresHidden, now }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const viewer = viewerRowOf(table.rows)
  const shownRows = isExpanded ? table.rows : collapsedRows(table.rows, viewer)
  const hiddenCount = table.rows.length - shownRows.length

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
        <Typography component="h3" sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 18 }}>Today's table</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{tableSummary(table, viewer, scoresHidden)}</Typography>
      </Box>
      <Box component="ol" aria-label={`Today's table for ${game.name}`} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {shownRows.map(row => <TableRow key={row.key} row={row} isRanked={table.isRanked} />)}
        {!viewer && <NotPlayedRow left={msUntilReset(window, now)} />}
      </Box>
      {table.rows.length > COLLAPSED_ROWS && (
        <Button size="small" onClick={() => setIsExpanded(expanded => !expanded)} sx={{ mt: 0.5, textTransform: 'none' }}>
          {isExpanded ? 'Show fewer' : `Show all ${table.rows.length} (${hiddenCount} more)`}
        </Button>
      )}
    </Box>
  )
}

function TableRow({ row, isRanked }) {
  const caption = `${row.isFriend || row.isViewer ? '' : 'not a friend · '}played ${formatClock(row.submittedAt)}`
  return (
    <Box component="li" sx={[rowSx, row.isViewer && viewerRowSx]}>
      <Position rank={isRanked ? row.rank : null} />
      <PlayerAvatar userId={row.userId} username={row.username} isViewer={row.isViewer} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: row.isFriend || row.isViewer ? 600 : 500, color: row.isFriend || row.isViewer ? 'text.primary' : 'text.secondary' }}>
          <PlayerName row={row} />
          {isRanked && row.rank === 1 && <Box component="span" role="img" aria-label="Leader" sx={{ ml: 0.5, color: leaderCrownColor }}>♛</Box>}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.2 }}>{caption}</Typography>
      </Box>
      <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
        {row.score == null ? <HiddenScore /> : formatNumber(row.score)}
      </Typography>
    </Box>
  )
}

function Position({ rank }) {
  if (isOnPodium(rank)) return <RankMedal rank={rank} />
  return (
    <Typography component="span" sx={{ fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, color: 'text.secondary', textAlign: 'center' }}>
      {rank ?? '–'}
    </Typography>
  )
}

function PlayerName({ row }) {
  if (row.isViewer) return 'You'
  if (row.userId == null) return row.username
  return <Box component={Link} to={`/users/${row.userId}`} sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{row.username}</Box>
}

function HiddenScore() {
  return <Typography component="span" variant="caption" sx={{ color: 'text.secondary' }}>hidden</Typography>
}

function NotPlayedRow({ left }) {
  return (
    <Box component="li" sx={[rowSx, viewerRowSx]}>
      <Position rank={null} />
      <PlayerAvatar isViewer />
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>You</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>not played yet</Typography>
      </Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'right' }}>{formatTimeLeft(left)} left</Typography>
    </Box>
  )
}

function collapsedRows(rows, viewer) {
  const top = rows.slice(0, COLLAPSED_ROWS)
  if (!viewer || top.includes(viewer)) return top
  return [...top.slice(0, COLLAPSED_ROWS - 1), viewer]
}

function tableSummary(table, viewer, scoresHidden) {
  if (scoresHidden) return 'Scores show once you submit'
  if (viewer?.rank != null) return `You're #${viewer.rank} of ${table.rows.length}`
  return countPlayers(table.rows.length)
}
