import React from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { Box } from '@mui/material'
import useSubmissionPair from '../hooks/useSubmissionPair'
import AppButton from '../components/ui/AppButton'
import PageHeader from '../components/ui/PageHeader'
import Loading from '../components/ui/Loading'
import NotFound from '../components/ui/NotFound'
import SeriesRecordBanner from '../components/Compare/SeriesRecordBanner'
import ComparePanel from '../components/Compare/ComparePanel'
import goBackOrRoute from '../utils/navigation'

const panelsSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }

export default function CompareSubmissions() {
  const { id1, id2 } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { first, second, loading, error } = useSubmissionPair(id1, id2)

  if (loading) return <Loading />
  if (error || !first || !second) return <NotFound message="Could not load submissions for comparison" />

  const goBack = () => goBackOrRoute(navigate, location, first.gameId ? `/games/${first.gameId}` : '/', {})
  const scoringDay = first.scoringDay === second.scoringDay ? first.scoringDay : null

  return (
    <Box>
      <PageHeader
        eyebrow={scoringDay ? `Head to head · Day ${scoringDay}` : 'Head to head'}
        title="Compare Submissions"
        actions={<AppButton onClick={goBack} variant="outlined">Back</AppButton>}
      />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <SeriesRecordBanner first={first} second={second} />
        <Box sx={panelsSx}>
          <ComparePanel submission={first} />
          <ComparePanel submission={second} />
        </Box>
      </Box>
    </Box>
  )
}
