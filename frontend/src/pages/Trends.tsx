import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../api/client'
import type { HealthMetric } from '../types'
import './Page.css'

function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

function ChartFrame({ children }: { children: (width: number) => ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setWidth(Math.max(0, Math.floor(el.getBoundingClientRect().width)))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="chart-wrap">
      {width > 0 ? children(width) : null}
    </div>
  )
}

export function Trends() {
  const [range, setRange] = useState<30 | 90 | 180>(90)
  const end = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const start = useMemo(() => addDays(end, -range), [end, range])

  const q = useQuery({
    queryKey: ['metrics', 'trends', start, end],
    queryFn: async () => {
      const { data } = await api.get<HealthMetric[]>('/metrics', { params: { start, end } })
      return data
    },
  })

  const chartData = useMemo(() => {
    const rows = [...(q.data ?? [])].sort((a, b) => a.entry_date.localeCompare(b.entry_date))
    return rows.map((r) => ({
      date: r.entry_date,
      weight: r.weight_kg ?? null,
      calories: r.calories ?? null,
      sleep: r.sleep_hours ?? null,
      steps: r.steps ?? null,
    }))
  }, [q.data])

  return (
    <div className="page">
      <header className="page-header">
        <h1>Long-term trends</h1>
        <p className="lead">Track your progress over time.</p>
      </header>

      <div className="row-actions" style={{ marginBottom: '1rem' }}>
        <span className="muted" style={{ marginRight: '0.5rem' }}>
          Range:
        </span>
        {[30, 90, 180].map((d) => (
          <button key={d} type="button" className={d === range ? 'btn primary' : 'btn secondary'} onClick={() => setRange(d as 30 | 90 | 180)}>
            {d} days
          </button>
        ))}
      </div>

      {q.isLoading && <p className="muted">Loading chart data…</p>}
      {q.isError && <p className="error">Could not load metrics.</p>}

      {q.isSuccess && chartData.length === 0 && <p className="muted">No metrics in this range yet. Log some days on the metrics page.</p>}

      {q.isSuccess && chartData.length > 0 && (
        <>
          <div className="chart-card">
            <h3>Weight (kg)</h3>
            <ChartFrame>
              {(width) => (
                <LineChart width={width} height={280} data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3344" />
                  <XAxis dataKey="date" tick={{ fill: '#9db0c4', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#9db0c4', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #334155' }} />
                  <Legend />
                  <Line type="monotone" dataKey="weight" stroke="#3dd6c6" dot={false} name="Weight" connectNulls />
                </LineChart>
              )}
            </ChartFrame>
          </div>

          <div className="chart-card">
            <h3>Calories</h3>
            <ChartFrame>
              {(width) => (
                <LineChart width={width} height={280} data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3344" />
                  <XAxis dataKey="date" tick={{ fill: '#9db0c4', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#9db0c4', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #334155' }} />
                  <Legend />
                  <Line type="monotone" dataKey="calories" stroke="#fbbf24" dot={false} name="Calories" connectNulls />
                </LineChart>
              )}
            </ChartFrame>
          </div>

          <div className="chart-card">
            <h3>Sleep (hours) and steps</h3>
            <ChartFrame>
              {(width) => (
                <LineChart width={width} height={280} data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3344" />
                  <XAxis dataKey="date" tick={{ fill: '#9db0c4', fontSize: 11 }} />
                  <YAxis yAxisId="left" tick={{ fill: '#9db0c4', fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#9db0c4', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #334155' }} />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="sleep" stroke="#a78bfa" dot={false} name="Sleep (h)" connectNulls />
                  <Line yAxisId="right" type="monotone" dataKey="steps" stroke="#38bdf8" dot={false} name="Steps" connectNulls />
                </LineChart>
              )}
            </ChartFrame>
          </div>
        </>
      )}
    </div>
  )
}
