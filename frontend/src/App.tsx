import { Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './auth/AuthContext'
import { Layout } from './components/Layout'
import { Blog } from './pages/Blog'
import { Dashboard } from './pages/Dashboard'
import { Goals } from './pages/Goals'
import { Insights } from './pages/Insights'
import { Login } from './pages/Login'
import { Metrics } from './pages/Metrics'
import { Register } from './pages/Register'
import { Trends } from './pages/Trends'

function GuestRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="full-screen-center">
        <p>Loading session…</p>
      </div>
    )
  }
  if (user) {
    return <Navigate to="/" replace />
  }
  return children
}

function ProtectedLayout() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="full-screen-center">
        <p>Loading session…</p>
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <Layout />
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/metrics" element={<Metrics />} />
        <Route path="/trends" element={<Trends />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/insights" element={<Insights />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
