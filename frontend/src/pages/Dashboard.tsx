import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { DashboardStats } from '../types'
import './Page.css'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  )
}

function fmtGoal(t: string | null) {
  if (!t) return '—'
  return t.replace(/_/g, ' ')
}

export function Dashboard() {
  const q = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async () => {
      const { data } = await api.get<DashboardStats>('/dashboard/stats')
      return data
    },
  })

  if (q.isLoading) return <div className="page">Loading your dashboard…</div>
  if (q.isError) return <div className="page error">Could not load dashboard.</div>

  const s = q.data!

  return (
    <div className="page">
      <header className="page-header">
        <h1>Your wellness snapshot</h1>
        <p className="lead">Latest metrics from your daily log and your active long-term goal.</p>
      </header>

      <div className="stat-grid">
        <Stat label="Latest weight (kg)" value={s.latest_weight_kg != null ? String(s.latest_weight_kg) : '—'} />
        <Stat label="Latest calories" value={s.latest_calories != null ? String(s.latest_calories) : '—'} />
        <Stat label="Latest sleep (h)" value={s.latest_sleep_hours != null ? String(s.latest_sleep_hours) : '—'} />
        <Stat label="Latest steps" value={s.latest_steps != null ? String(s.latest_steps) : '—'} />
      </div>

      <div className="panel">
        <h2>Active goal</h2>
        {s.active_goal_title ? (
          <p>
            <strong>{s.active_goal_title}</strong>
            <span className="badge">{fmtGoal(s.active_goal_type)}</span>
          </p>
        ) : (
          <p className="muted">No active goal yet.</p>
        )}
        <Link to="/goals" className="btn secondary inline">
          Manage goals
        </Link>
      </div>

      <div className="panel">
        <h2>Consistency</h2>
        <p>
          You logged metrics on <strong>{s.entries_last_7_days}</strong> day(s) in the last 7 days
          {s.last_metric_date ? (
            <>
              {' '}
              (last entry: <strong>{s.last_metric_date}</strong>)
            </>
          ) : null}
          .
        </p>
        <div className="row-actions">
          <Link to="/metrics" className="btn primary inline">
            Log metrics
          </Link>
          <Link to="/trends" className="btn secondary inline">
            View trends
          </Link>
          <Link to="/blog" className="btn secondary inline">
            Write in journal
          </Link>
          <Link to="/insights" className="btn secondary inline">
            AI weekly summary
          </Link>
        </div>
      </div>
    </div>
  )
}
