import React from 'react'
import { Box, Typography, CircularProgress } from '@mui/material'
import AppButton from '../ui/AppButton'
import SubmissionGrid from '../ui/SubmissionGrid/SubmissionGrid'

/**
 * A page-by-page list of submissions with its error, empty and loading states.
 * `list` is the result of `useSubmissionPages`, `compare` of `useCompareSelection`.
 */
export default function GameSubmissionsList({ list, compare }) {
  const isEmpty = !list.hasError && !list.isLoading && list.submissions.length === 0
  const isLoadingFirstPage = list.isLoading && list.submissions.length === 0

  return (
    <>
      {list.hasError && <ListLoadError onRetry={list.retry} />}
      {isEmpty && (
        <Typography variant="body2" sx={{ color: 'text.secondary', px: 1, py: 2 }}>No submissions for this day yet.</Typography>
      )}
      <SubmissionGrid
        submissions={list.submissions}
        cardPropsFor={submission => ({
          compareMode: compare.isComparing,
          selected: compare.isSelected(submission.id),
          onToggleCompare: compare.toggle,
        })}
      />
      {isLoadingFirstPage && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={28} /></Box>
      )}
      {list.hasMore && <LoadMoreButton isLoading={list.isLoading} onClick={list.loadMore} />}
    </>
  )
}

function ListLoadError({ onRetry }) {
  return (
    <Box sx={{ textAlign: 'center', py: 3 }}>
      <Typography gutterBottom>Failed to load submissions.</Typography>
      <AppButton onClick={onRetry}>Retry</AppButton>
    </Box>
  )
}

function LoadMoreButton({ isLoading, onClick }) {
  return (
    <Box sx={{ mt: 2, textAlign: 'center' }}>
      <AppButton variant="outlined" onClick={onClick} disabled={isLoading}>
        {isLoading ? 'Loading…' : 'Load more'}
      </AppButton>
    </Box>
  )
}
