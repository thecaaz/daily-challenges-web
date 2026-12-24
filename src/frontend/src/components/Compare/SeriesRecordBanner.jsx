import React from 'react'
import { Box, Typography } from '@mui/material'
import SportsScoreIcon from '@mui/icons-material/SportsScore'
import useSeriesRecord from '../../hooks/useSeriesRecord'
import { describeRun, formatSeries } from '../../utils/headToHeadText'
import { surfaceRadius } from '../../styles/tokens'
import ConsolePanel from '../ui/ConsolePanel'

const bannerSx = { display: 'flex', alignItems: 'flex-start', gap: 1.5, p: { xs: 1.5, sm: 2 } }
const iconSx = { display: 'grid', placeItems: 'center', flexShrink: 0, width: 40, height: 40, borderRadius: surfaceRadius.item, bgcolor: 'primary.light', color: 'primary.dark' }
const seriesSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontSize: 22, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }

/**
 * The series record of the two compared submitters, in the submissions' game
 * and overall. Renders nothing unless both are different registered users who
 * have met before.
 */
export default function SeriesRecordBanner({ first, second }) {
  const { series } = useSeriesRecord(first, second)
  if (!series) return null

  const { headToHead, gameRecord, viewerId } = series
  const { username, opponentUsername } = headToHead

  return (
    <ConsolePanel component="section" aria-label="Series record" sx={bannerSx}>
      <Box sx={iconSx} aria-hidden="true"><SportsScoreIcon /></Box>
      <Box sx={{ minWidth: 0 }}>
        {gameRecord && (
          <Box sx={{ mb: 0.5 }}>
            <Typography variant="overline" component="p" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>Series in {gameRecord.gameName}</Typography>
            <Typography sx={seriesSx}>{formatSeries(gameRecord.record, username, opponentUsername)}</Typography>
            <Typography variant="body2">{describeRun(gameRecord.currentRun, viewerId)}</Typography>
          </Box>
        )}
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Overall: {formatSeries(headToHead.record, username, opponentUsername)}
        </Typography>
      </Box>
    </ConsolePanel>
  )
}
