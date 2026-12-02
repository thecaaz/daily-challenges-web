import React from 'react'
import { useParams } from 'react-router-dom'
import { Box, Alert } from '@mui/material'
import useUserProfile from '../hooks/useUserProfile'
import UserProfileHeader from '../components/Profile/UserProfileHeader'
import TopGamesList from '../components/Profile/TopGamesList'
import AchievementsGrid from '../components/Profile/AchievementsGrid'
import HeadToHeadSection from '../components/Profile/HeadToHeadSection'
import SectionCard from '../components/ui/SectionCard'
import Loading from '../components/ui/Loading'
import NotFound from '../components/ui/NotFound'
import { columnSx, twoColumnLayoutSx } from '../components/Friends/socialStyles'
import { isNotFoundError } from '../api/httpStatus'
import { useAuth } from '../contexts/AuthContext'

const statusSx = { mt: 4 }

export default function UserProfile() {
  const { id } = useParams()
  const userId = Number(id)
  const { data: profile, loading, error } = useUserProfile(Number.isNaN(userId) ? null : userId)
  const viewerId = useAuth()?.user?.id ?? null

  if (loading) return <Box sx={statusSx}><Loading /></Box>
  if (Number.isNaN(userId) || isNotFoundError(error)) {
    return <Box sx={statusSx}><NotFound message="User not found." /></Box>
  }
  if (error) return <Box sx={statusSx}><Box role="alert">Failed to load profile. Please try again later.</Box></Box>
  if (!profile) return <Box sx={statusSx}><NotFound message="User not found." /></Box>

  const isOtherUsersProfile = viewerId != null && viewerId !== userId

  return (
    <Box>
      <UserProfileHeader profile={profile} />
      <Box sx={twoColumnLayoutSx}>
        <Box sx={columnSx}>
          {isOtherUsersProfile && <HeadToHeadSection viewerId={viewerId} opponentId={userId} />}
          <TopGames profile={profile} />
        </Box>
        <Box component="aside" sx={columnSx}>
          <AchievementsGrid userId={userId} />
        </Box>
      </Box>
    </Box>
  )
}

function TopGames({ profile }) {
  return (
    <SectionCard title="Top games" isList={false}>
      <Box sx={{ px: 0.5, pb: 0.5 }}>
        {profile.scoresHidden && (
          <Alert severity="info" sx={{ mb: 1.5 }}>
            Today's scores are hidden and not included here until the day is over.
          </Alert>
        )}
        <TopGamesList games={profile.topGames || []} />
      </Box>
    </SectionCard>
  )
}
