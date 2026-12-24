import React from 'react'
import { Box, Typography } from '@mui/material'
import SectionCard from '../ui/SectionCard'
import MissionGameRow from './MissionGameRow'
import RuleNote from './RuleNote'
import RankReadout from './RankReadout'
import useNow from '../../hooks/useNow'
import { landedOf, otherPendingOf, pendingFavoritesOf } from '../../utils/missionGames'
import { formatHms, formatTimeLeft, msUntilReset } from '../../utils/scoringWindow'
import { URGENT_MS, monoLabelSx, monoSmallSx, tMinusSx } from './missionStyles'

const SECOND_MS = 1000
const timeZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone?.split('/').pop()?.replace(/_/g, ' ')

/**
 * Panel 01: every game on the map with a live T-minus to its reset,
 * grouped into favourites still to play, other games and the ones landed
 * today (with rank and when they reopen). Clicking a row locks the map on
 * it; pointing at one lights up its planet.
 */
export default function CountdownBoard({ missionGames, selection }) {
  const now = useNow(SECOND_MS)

  return (
    <SectionCard index="01" title="Countdown board" subtitle={timeZoneName ? `${timeZoneName} time` : 'your time'} isList={false}>
      {boardGroups(missionGames).map(group => (
        <Box key={group.title} sx={{ mb: 1.5 }}>
          <Box sx={{ ...monoLabelSx, display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
            <span>{group.title}</span><span>{group.entries.length}</span>
          </Box>
          {group.entries.length === 0
            ? <Typography variant="body2" sx={{ color: 'text.secondary', py: 0.75 }}>{group.emptyText}</Typography>
            : (
              <Box component="ul" sx={{ m: 0, p: 0 }}>
                {group.entries.map(entry => (
                  <MissionGameRow
                    key={entry.id}
                    entry={entry}
                    selection={selection}
                    detail={group.isLanded ? <LandedDetail entry={entry} now={now} /> : <PendingDetail entry={entry} now={now} />}
                  />
                ))}
              </Box>
            )}
        </Box>
      ))}
    </SectionCard>
  )
}

/** The board's groups; "Not in favorites" is left out while it is empty, the others say why they are. */
function boardGroups(missionGames) {
  const hasFavorites = missionGames.some(entry => entry.isFavorite)
  return [
    { title: 'Pending favorites · awaiting launch', entries: pendingFavoritesOf(missionGames), isLanded: false, emptyText: hasFavorites ? 'All favorites landed.' : 'No favorites yet. Star a game to add it to your mission.' },
    { title: 'Not in favorites', entries: otherPendingOf(missionGames), isLanded: false },
    { title: 'Landed today · next window', entries: landedOf(missionGames), isLanded: true, emptyText: 'Nothing landed yet today.' },
  ].filter(group => group.entries.length > 0 || group.emptyText)
}

function PendingDetail({ entry, now }) {
  const left = msUntilReset(entry.window, now)
  return (
    <>
      <Typography component="span" sx={{ ...tMinusSx, color: left < URGENT_MS ? 'primary.main' : 'text.primary' }}>
        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>T-</Box>{formatHms(left)}
      </Typography>
      <RuleNote rankingMode={entry.game.rankingMode} />
    </>
  )
}

function LandedDetail({ entry, now }) {
  return (
    <>
      <RankReadout rank={entry.rank} />
      <Typography component="span" sx={monoSmallSx}>reopens in {formatTimeLeft(msUntilReset(entry.window, now))}</Typography>
    </>
  )
}
