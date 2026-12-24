import React from 'react'
import { Box, Chip, Paper, Skeleton, Typography } from '@mui/material'
import GameCard from '../components/ui/GameCard/GameCard'
import AppButton from '../components/ui/AppButton'
import ConsolePanel from '../components/ui/ConsolePanel'
import PageHeader from '../components/ui/PageHeader'
import useGames from '../hooks/useGames'
import { surfaceRadius } from '../styles/tokens'

const SKELETON_CARD_COUNT = 6
const gridSx = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: 2.5 }
const noticeSx = { textAlign: 'center', py: { xs: 6, sm: 8 }, px: 2 }
const noticeTitleSx = { fontFamily: "'Baloo 2', 'Poppins', sans-serif", fontWeight: 700, fontSize: 24, mb: 0.5 }

export default function Games() {
  const { games, loading, error, retry } = useGames()
  const isFirstLoad = loading && games.length === 0
  const showsCount = !error && games.length > 0

  return (
    <Box>
      <PageHeader
        eyebrow="Today's challenges"
        title="Games"
        subtitle="Play a game, submit your score, and see where you stand before it resets."
        actions={showsCount && <GameCount count={games.length} />}
      />
      <GamesContent games={games} error={error} isFirstLoad={isFirstLoad} onRetry={retry} />
    </Box>
  )
}

function GamesContent({ games, error, isFirstLoad, onRetry }) {
  if (error) {
    return (
      <Notice title="Couldn't load the games" text="Please check your connection and try again.">
        <AppButton onClick={onRetry} sx={{ mt: 2 }}>Retry</AppButton>
      </Notice>
    )
  }
  if (isFirstLoad) return <GamesSkeleton />
  if (games.length === 0) return <Notice icon="🎮" title="No games yet" text="Check back soon — challenges are coming!" />

  return (
    <Box sx={gridSx}>
      {games.map(game => <GameCard key={game.id} game={game} />)}
    </Box>
  )
}

function GameCount({ count }) {
  return <Chip label={`${count} game${count !== 1 ? 's' : ''}`} color="primary" sx={{ fontWeight: 700 }} />
}

function Notice({ icon, title, text, children }) {
  return (
    <ConsolePanel sx={noticeSx}>
      {icon && <Typography aria-hidden="true" sx={{ fontSize: 48, lineHeight: 1, mb: 1 }}>{icon}</Typography>}
      <Typography component="h2" sx={noticeTitleSx}>{title}</Typography>
      <Typography sx={{ color: 'text.secondary' }}>{text}</Typography>
      {children}
    </ConsolePanel>
  )
}

function GamesSkeleton() {
  return (
    <Box sx={gridSx} aria-busy="true" aria-label="Loading games">
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <Paper key={index} elevation={0} sx={{ borderRadius: surfaceRadius.card, p: 1.5 }}>
          <Skeleton variant="rounded" height={112} sx={{ borderRadius: surfaceRadius.tile }} />
          <Skeleton width="55%" height={30} sx={{ mt: 1.5 }} />
          <Skeleton width="80%" height={26} />
          <Skeleton variant="rounded" width={140} height={34} sx={{ mt: 1.5 }} />
        </Paper>
      ))}
    </Box>
  )
}
