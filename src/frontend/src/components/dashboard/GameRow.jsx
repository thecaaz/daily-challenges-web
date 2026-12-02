import React from 'react'
import { Typography } from '@mui/material'
import GameListRow from './GameListRow'

const GAME_ROW_LOOK = { titleMaxWidth: 160, titleRowSx: { flexWrap: 'wrap' } }

/** A game in a dashboard list, with an optional `caption` line such as "3 players today". */
export default function GameRow({ game, caption, plateBadge }) {
  return (
    <GameListRow game={game} look={GAME_ROW_LOOK} plateBadge={plateBadge}>
      {caption && (
        <Typography variant="caption" component="div" sx={{ color: 'text.secondary', lineHeight: 1.3 }}>
          {caption}
        </Typography>
      )}
    </GameListRow>
  )
}
