import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { WeeklyInsight } from '../types'
import './Page.css'

function mondayISO(d: Date): string {
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const m = new Date(d)
  m.setDate(d.getDate() + diff)
  return m.toISOString().slice(0, 10)
}

export function Insights() {
  const qc = useQueryClient()

  const listQuery = useQuery({
    queryKey: ['insights', 'weekly'],
    queryFn: async () => {
      const { data } = await api.get<WeeklyInsight[]>('/insights/weekly')
      return data
    },
  })

  const genMut = useMutation({
    mutationFn: async (weekStart: string) => {
      const { data } = await api.post<WeeklyInsight>(
        `/insights/weekly/generate`,
        undefined,
        { params: { week_start: weekStart } },
      )
      return data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['insights', 'weekly'] })
    },
  })

  const thisMonday = mondayISO(new Date())

  return (
    <div className="page">
      <header className="page-header">
        <h1>AI insights</h1>
        <p className="lead">
          The model reads your weekly metric trends together with journal entries, then proposes a narrative summary and
          practical guidelines aligned with your active goal (using up to the last month of context).
        </p>
      </header>

      <div className="panel">
        <h2>Generate this week</h2>
        <p className="muted">Week starting Monday: {thisMonday}</p>
        <button type="button" className="btn primary" disabled={genMut.isPending} onClick={() => genMut.mutate(thisMonday)}>
          {genMut.isPending ? 'Calling Gemini…' : 'Generate / refresh weekly insight'}
        </button>
        {genMut.isError && <p className="error" style={{ marginTop: '0.75rem' }}>Generation failed. Check API keys and try again.</p>}
      </div>

      <div className="panel">
        <h2>Past summaries</h2>
        {listQuery.isLoading && <p className="muted">Loading…</p>}
        {listQuery.isError && <p className="error">Could not load insights.</p>}
        {listQuery.isSuccess && listQuery.data!.length === 0 && <p className="muted">No generated insights yet.</p>}
        {listQuery.isSuccess && (
          <div className="blog-list">
            {listQuery.data!.map((w) => (
              <article key={w.id} className="blog-card">
                <h3>Week of {w.week_start}</h3>
                <div className="blog-meta">Generated {new Date(w.generated_at).toLocaleString()}</div>
                <h4 style={{ margin: '0.75rem 0 0.25rem', fontSize: '0.95rem' }}>Weekly summary</h4>
                <div className="insight-block">{w.summary}</div>
                <h4 style={{ margin: '0.75rem 0 0.25rem', fontSize: '0.95rem' }}>Guidelines</h4>
                <div className="insight-block">{w.guidelines}</div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
