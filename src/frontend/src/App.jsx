import React, { Suspense, lazy } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { Box } from '@mui/material'
import Dashboard from './pages/Dashboard'
import GameBar from './components/GameBar'
import Login from './pages/Login'
import ErrorBoundary from './components/ErrorBoundary'
import NotFound from './components/ui/NotFound'
import Loading from './components/ui/Loading'
import { useAuth } from './contexts/AuthContext'

/** Every page shares one width and padding, matching the dashboard. */
const pageSx = { maxWidth: 1360, mx: 'auto', px: { xs: 1.5, sm: 2.5 }, pt: { xs: 2, sm: 2.5 }, pb: 8 }

/** Pages other than the landing and login pages load on first visit, keeping them out of the initial bundle. */
const Games = lazy(() => import('./pages/Games'))
const Admin = lazy(() => import('./pages/Admin'))
const AdminUsers = lazy(() => import('./pages/AdminUsers'))
const Submit = lazy(() => import('./pages/Submit'))
const SubmissionDetail = lazy(() => import('./pages/SubmissionDetail'))
const CompareSubmissions = lazy(() => import('./pages/CompareSubmissions'))
const GameSubmissions = lazy(() => import('./pages/GameSubmissions'))
const GameHighscore = lazy(() => import('./pages/GameHighscore'))
const PersonalHighscore = lazy(() => import('./pages/PersonalHighscore'))
const Register = lazy(() => import('./pages/Register'))
const UserProfile = lazy(() => import('./pages/UserProfile'))
const Play = lazy(() => import('./pages/Play'))
const DashboardPlay = lazy(() => import('./pages/DashboardPlay'))
const Extension = lazy(() => import('./pages/Extension'))
const Friends = lazy(() => import('./pages/Friends'))
const Leagues = lazy(() => import('./pages/Leagues'))
const LeagueDetail = lazy(() => import('./pages/LeagueDetail'))
const LeagueJoin = lazy(() => import('./pages/LeagueJoin'))
const TimeguessrDebug = lazy(() => import('./pages/TimeguessrDebug'))

export default function App() {
  const location = useLocation()
  const { user } = useAuth()
  const showDebugRoute = import.meta.env.DEV || !!user?.isAdmin

  return (
    <div>
      <GameBar />
      <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/compare/:id1/:id2" element={<Box sx={pageSx}><CompareSubmissions /></Box>} />
        <Route path="/dashboard/play" element={<Box sx={pageSx}><DashboardPlay /></Box>} />
        <Route path="/dashboard" element={<Box sx={pageSx}><Dashboard /></Box>} />
        <Route path="/" element={<Box sx={pageSx}><Dashboard /></Box>} />
        <Route path="*" element={
          <Box sx={pageSx}>
            <Routes>
              <Route path="/games" element={<Games />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/debug/timeguessr" element={showDebugRoute ? <TimeguessrDebug /> : <NotFound />} />
              <Route path="/play/:gameId" element={<Play />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/submit/:gameId" element={<Submit />} />
              <Route path="/submission/:id" element={<SubmissionDetail />} />
              <Route path="/games/:gameId" element={<GameSubmissions />} />
              <Route path="/games/:gameId/highscore" element={<GameHighscore />} />
              <Route path="/games/:gameId/personal-highscore" element={<PersonalHighscore />} />
              <Route path="/users/:id" element={<UserProfile />} />
              <Route path="/friends" element={<Friends />} />
              <Route path="/leagues" element={<Leagues />} />
              <Route path="/leagues/:id" element={<LeagueDetail />} />
              <Route path="/leagues/join/:token" element={<LeagueJoin />} />
              <Route path="/extension" element={<Extension />} />
              <Route path="*" element={<NotFound message="Page not found." />} />
            </Routes>
          </Box>
        } />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </div>
  )
}
