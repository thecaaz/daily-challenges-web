import React from 'react'
import { Box } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import AppButton from '../components/ui/AppButton'
import PageHeader from '../components/ui/PageHeader'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import CreateGameForm from '../components/Admin/CreateGameForm'
import AdminGameList from '../components/Admin/AdminGameList'
import EditGameForm from '../components/Admin/EditGameForm'
import AdminSubmissionsTable from '../components/Admin/AdminSubmissionsTable'
import useRequireAdmin from '../hooks/useRequireAdmin'
import useConfirm from '../hooks/useConfirm'
import useAdminGames from '../hooks/useAdminGames'
import useGameEditor from '../hooks/useGameEditor'
import useAdminSubmissions from '../hooks/useAdminSubmissions'
import useDeleteGame from '../hooks/useDeleteGame'

/** The create form sits beside the game list on wide screens and below it on narrower ones. */
const layoutSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '380px minmax(0, 1fr)' }, gap: 2.5, alignItems: 'start' }
const createColumnSx = { order: { xs: 1, lg: 0 }, minWidth: 0 }

export default function Admin() {
  const { isAuthorized } = useRequireAdmin()
  if (!isAuthorized) return null
  return <AdminDashboard />
}

function AdminDashboard() {
  const { confirm, dialogProps } = useConfirm()
  const { games, reload: reloadGames } = useAdminGames()
  const editor = useGameEditor({ onSaved: reloadGames })
  const submissions = useAdminSubmissions(confirm)
  const deleteGame = useDeleteGame({
    confirm,
    onDeleted: (gameId) => {
      editor.cancelIfEditing(gameId)
      submissions.closeIfShowing(gameId)
      reloadGames()
    },
  })

  const renderGameDetails = game => (
    <>
      {editor.isEditing && editor.editingGame.id === game.id && <EditGameForm key={game.id} editor={editor} />}
      {submissions.selectedGameId === game.id && (
        <AdminSubmissionsTable
          submissions={submissions.submissions}
          onScoreChange={submissions.setScore}
          onSave={submissions.save}
          onDelete={submissions.remove}
        />
      )}
    </>
  )

  return (
    <>
      <PageHeader eyebrow="Admin" title="Games" subtitle="Add and edit games, and moderate their submissions." actions={<AdminShortcuts />} />
      <Box sx={layoutSx}>
        <Box sx={createColumnSx}>
          <CreateGameForm acceptsPaste={!editor.isEditing} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <AdminGameList
            games={games}
            onEdit={editor.start}
            onDelete={deleteGame}
            onManageSubmissions={submissions.show}
            renderDetails={renderGameDetails}
          />
        </Box>
      </Box>
      <ConfirmDialog {...dialogProps} />
    </>
  )
}

function AdminShortcuts() {
  const navigate = useNavigate()

  return (
    <>
      <AppButton onClick={() => navigate('/admin/users')}>Manage Users</AppButton>
      <AppButton variant="outlined" onClick={() => navigate('/debug/timeguessr')}>Debug Timeguessr Test</AppButton>
    </>
  )
}
