import React from 'react'
import {
  Box, Typography, Table, TableBody, TableCell, TableHead, TableRow,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { Link } from 'react-router-dom'
import imageUrl from '../../utils/imageUrl'
import UserLink from '../ui/UserLink'
import PlayerAvatar from '../ui/PlayerAvatar'
import RankMedal, { isOnPodium } from '../ui/RankMedal'
import { surfaceRadius, leaderCrownColor } from '../../styles/tokens'
import { bigNumberSx } from '../Friends/socialStyles'

const HIDDEN_RANK = '–'

const tableSx = {
  '& td, & th': { px: { xs: 0.75, sm: 1.25 } },
  '& td': { py: 0.75 },
}

const viewerRowSx = theme => ({
  '& td': { bgcolor: alpha(theme.palette.primary.main, 0.14), borderColor: 'transparent' },
  '& td:first-of-type': { borderTopLeftRadius: surfaceRadius.item, borderBottomLeftRadius: surfaceRadius.item },
  '& td:last-of-type': { borderTopRightRadius: surfaceRadius.item, borderBottomRightRadius: surfaceRadius.item },
})

/**
 * Ranked league entries for one game and day. An entry's score, rank and
 * screenshot are masked when the day's scores are hidden or it has no score.
 */
export default function LeagueLeaderboardTable({ leaderboard, currentUserId }) {
  return (
    <Table size="small" sx={tableSx}>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: 40 }}>#</TableCell>
          <TableCell>Player</TableCell>
          <TableCell align="right">Score</TableCell>
          <TableCell sx={{ width: { xs: 64, sm: 96 } }}>Screenshot</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {leaderboard.entries.map(entry => (
          <LeaderboardRow
            key={entry.userId}
            entry={entry}
            isHidden={leaderboard.scoresHidden || entry.score == null}
            isCurrentUser={entry.userId === currentUserId}
          />
        ))}
      </TableBody>
    </Table>
  )
}

function LeaderboardRow({ entry, isHidden, isCurrentUser }) {
  const hasScreenshot = !isHidden && entry.screenshotUrl && entry.submissionId != null

  return (
    <TableRow sx={isCurrentUser ? viewerRowSx : null}>
      <TableCell><Position rank={isHidden ? null : entry.rank} /></TableCell>
      <TableCell sx={{ maxWidth: 0, width: '100%' }}>
        <PlayerCell entry={entry} isLeader={!isHidden && entry.rank === 1} />
      </TableCell>
      <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {isHidden
          ? <Typography variant="caption" component="span" sx={{ color: 'text.secondary' }}>Hidden</Typography>
          : entry.score}
      </TableCell>
      <TableCell>
        {hasScreenshot
          ? <ScreenshotThumbnail entry={entry} />
          : <Typography variant="caption" sx={{ color: 'text.disabled' }}>—</Typography>}
      </TableCell>
    </TableRow>
  )
}

function Position({ rank }) {
  if (isOnPodium(rank)) return <RankMedal rank={rank} size={26} />
  return (
    <Typography component="span" sx={{ ...bigNumberSx, color: 'text.secondary', display: 'block', textAlign: 'center', width: 26 }}>
      {rank ?? HIDDEN_RANK}
    </Typography>
  )
}

function PlayerCell({ entry, isLeader }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
      <PlayerAvatar userId={entry.userId} username={entry.username} size={28} />
      <Typography variant="body2" noWrap sx={{ fontWeight: 600, minWidth: 0, '& a:hover': { textDecoration: 'underline' } }}>
        <UserLink userId={entry.userId}>{entry.username}</UserLink>
      </Typography>
      {isLeader && <Box component="span" role="img" aria-label="Leader" sx={{ color: leaderCrownColor, flexShrink: 0 }}>♛</Box>}
    </Box>
  )
}

function ScreenshotThumbnail({ entry }) {
  return (
    <Link to={`/submission/${entry.submissionId}`}>
      <Box
        component="img"
        src={imageUrl(entry.thumbnailUrl ?? entry.screenshotUrl)}
        alt={`${entry.username} screenshot`}
        loading="lazy"
        sx={{
          height: { xs: 36, sm: 44 },
          width: 'auto',
          maxWidth: { xs: 56, sm: 80 },
          borderRadius: 1,
          objectFit: 'cover',
          display: 'block',
          cursor: 'pointer',
          boxShadow: theme => `inset 0 0 0 1px ${theme.palette.divider}`,
          '&:hover': { opacity: 0.85 },
        }}
      />
    </Link>
  )
}
