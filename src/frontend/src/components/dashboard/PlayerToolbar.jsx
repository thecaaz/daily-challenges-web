import React from 'react'
import { Box, IconButton, Tooltip, Typography } from '@mui/material'
import FullscreenIcon from '@mui/icons-material/Fullscreen'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import SkipNextIcon from '@mui/icons-material/SkipNext'
import ExitToAppIcon from '@mui/icons-material/ExitToApp'
import { useNavigate } from 'react-router-dom'
import AppButton from '../ui/AppButton'
import GamePlate from '../ui/GamePlate'
import getTokens, { surfaceRadius } from '../../styles/tokens'

const barSx = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 1,
  p: '10px 12px',
  borderRadius: surfaceRadius.tab,
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: theme => getTokens(theme.palette.mode).surface2,
}
const titleSx = { display: 'flex', alignItems: 'center', gap: 1.25, mr: 'auto', minWidth: 0, fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 20, lineHeight: 1.2 }
const progressSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: 'text.secondary', px: 0.5 }

/** Title, progress and controls of the favorites player; `player` is useFavoritesPlayer's state. */
export default function PlayerToolbar({ player }) {
  const navigate = useNavigate()
  const { current, currentIndex, queue, currentUrl, isMaximized, setIsMaximized, advance } = player
  const { canCapture, showSubmission, capturing, submitScore } = player.capture
  const isPlaying = Boolean(currentUrl) && !showSubmission
  const canSubmit = isPlaying && canCapture
  const canMaximize = isPlaying && !isMaximized

  return (
    <Box sx={barSx}>
      <Typography component="h2" sx={titleSx}>
        <GamePlate game={current} width={84} height={30} />
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{current.name}</Box>
      </Typography>
      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
        <Typography component="span" sx={progressSx}>{currentIndex + 1} / {queue.length}</Typography>
        {currentUrl && (
          <Tooltip title="Open in new tab">
            <IconButton href={currentUrl} target="_blank" rel="noopener noreferrer" size="small" aria-label="Open in new tab">
              <OpenInNewIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        {canSubmit && (
          <AppButton onClick={submitScore} variant="contained" size="small" disabled={capturing}>
            {capturing ? 'Capturing…' : 'Submit'}
          </AppButton>
        )}
        {canMaximize && (
          <Tooltip title="Maximize">
            <IconButton onClick={() => setIsMaximized(true)} size="small" aria-label="Maximize">
              <FullscreenIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip title="Skip">
          <span>
            <IconButton size="small" onClick={advance} disabled={capturing} aria-label="Skip">
              <SkipNextIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Quit">
          <IconButton size="small" onClick={() => navigate('/dashboard')} aria-label="Quit">
            <ExitToAppIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )
}
