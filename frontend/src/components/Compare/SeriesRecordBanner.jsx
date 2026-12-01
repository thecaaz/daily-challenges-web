import React from 'react'
import { Box, Card, Typography } from '@mui/material'
import useSeriesRecord from '../../hooks/useSeriesRecord'
import { describeRun, formatSeries } from '../../utils/headToHeadText'
import { placeholderGradient } from '../../styles/tokens'

const BANNER_BACKGROUND = placeholderGradient(0.12)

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
    <Card variant="outlined" component="section" aria-label="Series record" sx={{ p: 2, mb: 2, background: BANNER_BACKGROUND }}>
      {gameRecord && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="overline" sx={{ color: 'text.secondary' }}>Series in {gameRecord.gameName}</Typography>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
            {formatSeries(gameRecord.record, username, opponentUsername)}
          </Typography>
          <Typography variant="body2">{describeRun(gameRecord.currentRun, viewerId)}</Typography>
        </Box>
      )}
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        Overall: {formatSeries(headToHead.record, username, opponentUsername)}
      </Typography>
    </Card>
  )
}
