import React, { useRef } from 'react'
import { Box, Typography } from '@mui/material'
import AppButton from '../components/ui/AppButton'
import PageHeader from '../components/ui/PageHeader'
import { useScoreCapture } from '../hooks/useScoreCapture'
import useObjectUrl from '../hooks/useObjectUrl'
import getTokens, { surfaceRadius } from '../styles/tokens'
import ConsolePanel from '../components/ui/ConsolePanel'

const GAME_URL = 'https://timeguessr.com/roundonedaily'
const FRAME_HEIGHT = 800
const PREVIEW_MAX_WIDTH = 480

const stageSx = { height: FRAME_HEIGHT, maxHeight: '80vh', overflow: 'hidden', borderRadius: surfaceRadius.tile, border: '1.5px solid', borderColor: 'divider' }
const outputSx = { p: 2, mt: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }
const scoreSx = { m: 0, p: 1.5, whiteSpace: 'pre-wrap', borderRadius: surfaceRadius.item, bgcolor: theme => getTokens(theme.palette.mode).codeBackground, fontSize: 13 }
const previewSx = { display: 'block', maxWidth: `min(100%, ${PREVIEW_MAX_WIDTH}px)`, border: '1px solid', borderColor: 'divider', borderRadius: surfaceRadius.item, p: 0.5 }

export default function TimeguessrDebug() {
  const iframeRef = useRef(null)
  const { score, capturedFile, submitScore, canCapture, capturing, captureError } = useScoreCapture(iframeRef, { url: GAME_URL })
  const previewUrl = useObjectUrl(capturedFile)
  const hasOutput = Boolean(captureError || score || previewUrl)

  return (
    <Box>
      <PageHeader
        eyebrow="Debug"
        title="Debug Timeguessr Test"
        subtitle={canCapture ? 'Capture the round result through the ScoreBridge extension.' : 'ScoreBridge extension not detected'}
        actions={<AppButton onClick={submitScore} disabled={capturing}>Submit score</AppButton>}
      />
      <Box sx={stageSx}>
        <iframe ref={iframeRef} src={GAME_URL} style={{ width: '100%', height: '100%', border: 0 }} title="Timeguessr" />
      </Box>
      {hasOutput && (
        <ConsolePanel sx={outputSx}>
          {captureError && <Typography color="error">Capture failed: {captureError}</Typography>}
          {score && <Box component="pre" sx={scoreSx}>{score}</Box>}
          {previewUrl && <Box component="img" src={previewUrl} alt="capture preview" sx={previewSx} />}
        </ConsolePanel>
      )}
    </Box>
  )
}
