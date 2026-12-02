import React from 'react'
import { Box, Typography } from '@mui/material'
import SectionCard from '../ui/SectionCard'
import MissionGameRow from './MissionGameRow'
import RuleNote from './RuleNote'
import RankReadout from './RankReadout'
import useNow from '../../hooks/useNow'
import { landedOf, otherPendingOf, pendingFavoritesOf } from '../../utils/missionGames'
import { formatHms, formatTimeLeft, msUntilReset } from '../../utils/scoringWindow'
import { monoLabelSx, monoSmallSx, tMinusSx } from './missionStyles'

const SECOND_MS = 1000
const URGENT_MS = 3 * 60 * 60 * 1000
const timeZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone?.split('/').pop()?.replace(/_/g, ' ')

/**
 * Panel 01: every game on the map with a live T-minus to its reset,
 * grouped into favourites still to play, other games and the ones landed
 * today (with rank and when they reopen). Clicking a row locks the map on it.
 */
export default function CountdownBoard({ missionGames, selectedId, onSelect }) {
  const now = useNow(SECOND_MS)
  const groups = [
    { title: 'Pending favorites · awaiting launch', entries: pendingFavoritesOf(missionGames), isLanded: false, emptyText: 'All favourites landed.' },
    { title: 'Not in favorites', entries: otherPendingOf(missionGames), isLanded: false },
    { title: 'Landed today · next window', entries: landedOf(missionGames), isLanded: true, emptyText: 'Nothing landed yet today.' },
  ].filter(group => group.entries.length > 0 || group.emptyText)

  return (
    <SectionCard index="01" title="Countdown board" subtitle={timeZoneName ? `${timeZoneName} time` : 'your time'} isList={false}>
      {groups.map(group => (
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
                    isSelected={entry.id === selectedId}
                    onSelect={onSelect}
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
