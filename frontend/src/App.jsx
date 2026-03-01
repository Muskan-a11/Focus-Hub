import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import NewTaskPage from './pages/NewTaskPage'
import Chat from './pages/Chat'
import Standup from './pages/Standup'
import StudyPlanner from './pages/StudyPlanner'
import FocusTimer from './pages/FocusTimer'
import ProtectedRoute from './components/ProtectedRoute'
import Notes from './pages/Notes'
import FlashcardList from './pages/FlashcardList'
import StudySession from './pages/StudySession'
import StudyStats from './pages/StudyStats'
import Calendar from './pages/Calendar'
import AITutor from './pages/AITutor'
import StudyGroups from './pages/StudyGroups'
import GroupDetail from './pages/GroupDetail'

function App() {
  const { user, loading } = useAuth()

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        {/* Public routes */}
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/dashboard" replace /> : <Register />}
        />

        {/* Protected routes */}
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="tasks/new" element={<NewTaskPage />} />
          <Route path="chat" element={<Chat />} />
          <Route path="standup" element={<Standup />} />
          <Route path="study-planner" element={<StudyPlanner />} />
          <Route path="focus" element={<FocusTimer />} />
          <Route path="notes" element={<Notes />} />
          <Route path="flashcards" element={<FlashcardList />} />
          <Route path="flashcards/study" element={<StudySession />} />
          <Route path="analytics" element={<StudyStats />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="ai-tutor" element={<AITutor />} />
          <Route path="study-groups" element={<StudyGroups />} />
          <Route path="study-groups/:id" element={<GroupDetail />} />
        </Route>

        {/* Catch all */}
        <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      </Routes>
    </div>
  )
}

export default App 