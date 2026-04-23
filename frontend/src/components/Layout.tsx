import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import './Layout.css'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'nav-link active' : 'nav-link'

export function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden />
          <div>
            <div className="brand-title">Health Tracker</div>
            <div className="brand-sub">AI-assisted wellness</div>
          </div>
        </div>
        <nav className="nav">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/metrics" className={linkClass}>
            Daily metrics
          </NavLink>
          <NavLink to="/trends" className={linkClass}>
            Trends
          </NavLink>
          <NavLink to="/goals" className={linkClass}>
            Goals
          </NavLink>
          <NavLink to="/blog" className={linkClass}>
            Journal
          </NavLink>
          <NavLink to="/insights" className={linkClass}>
            AI Insights
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="user-email">{user?.email}</div>
          <button type="button" className="btn ghost" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
