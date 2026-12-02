import React from 'react'
import { Box } from '@mui/material'
import AppButton from './ui/AppButton'
import CenteredMessageCard from './ui/CenteredMessageCard'

// Catches render errors below it and shows a friendly fallback instead of a
// blank page. Pass `resetKey` (e.g. the current pathname) to clear the error
// when the user navigates elsewhere.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error', error, info?.componentStack)
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <Box role="alert" sx={{ px: 2, pt: 2 }}>
        <CenteredMessageCard
          emoji="😵"
          title="Something went wrong"
          action={<AppButton onClick={() => window.location.reload()}>Reload page</AppButton>}
        >
          This page hit an unexpected error. Reloading usually fixes it.
        </CenteredMessageCard>
      </Box>
    )
  }
}
