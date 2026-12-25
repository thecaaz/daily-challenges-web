import React from 'react'
import { Box, Typography } from '@mui/material'
import FlagIcon from '@mui/icons-material/Flag'
import { formatTimeLeft, msUntilReset, scoringWindowOf, soonestResetFirst } from '../../utils/scoringWindow'
import formatNumber from '../../utils/formatNumber'
import { displayFont } from '../../styles/tokens'
import { monoLabelSx, monoSmallSx } from './missionStyles'

const cardSx = { border: '1px solid', borderColor: 'success.main', p: 2, display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', columnGap: 1.5, alignItems: 'center' }

/** The day's wrap-up once every favourite has landed: XP earned today and when the next game opens again. */
export default function MissionComplete({ favoriteGames, xpEarnedToday, now }) {
  const next = nextToReopen(favoriteGames, now)

  return (
    <Box role="status" sx={cardSx}>
      <FlagIcon aria-hidden="true" sx={{ fontSize: 40, color: 'success.main' }} />
      <Box>
        <Typography component="h3" sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: 24, lineHeight: 1.1 }}>Mission complete</Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          Every favorite has landed{xpEarnedToday > 0 && `, +${formatNumber(xpEarnedToday)} XP today`}.
        </Typography>
      </Box>
      {next && (
        <Box sx={{ gridColumn: '1 / -1', borderTop: '1px dashed', borderColor: 'divider', mt: 1.5, pt: 1.25 }}>
          <Typography component="p" sx={monoLabelSx}>Next launch window</Typography>
          <Typography component="p" sx={{ ...monoSmallSx, fontSize: 14, color: 'text.primary' }}>{next.name} in {next.timeLeft}</Typography>
        </Box>
      )}
    </Box>
  )
}

function nextToReopen(games, now) {
  const [next] = soonestResetFirst(games)
  const window = scoringWindowOf(next)
  return window ? { name: next.name, timeLeft: formatTimeLeft(msUntilReset(window, now)) } : null
}
