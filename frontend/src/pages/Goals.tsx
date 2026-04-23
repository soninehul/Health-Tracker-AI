import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { GoalType, HealthGoal } from '../types'
import './Page.css'

const GOAL_OPTIONS: { value: GoalType; label: string }[] = [
  { value: 'lose_weight', label: 'Lose weight' },
  { value: 'gain_muscle', label: 'Gain muscle' },
  { value: 'recomp', label: 'Recomposition (muscle up, fat down)' },
  { value: 'maintain', label: 'Maintain weight & wellness' },
  { value: 'general_wellness', label: 'General wellness' },
]

export function Goals() {
  const qc = useQueryClient()
  const [title, setTitle] = useState('')
  const [goalType, setGoalType] = useState<GoalType>('lose_weight')
  const [description, setDescription] = useState('')

  const goalsQuery = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const { data } = await api.get<HealthGoal[]>('/goals')
      return data
    },
  })

  const createMut = useMutation({
    mutationFn: async () => {
      await api.post('/goals', {
        goal_type: goalType,
        title: title.trim() || GOAL_OPTIONS.find((g) => g.value === goalType)!.label,
        description: description.trim() || null,
        is_active: true,
      })
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['goals'] })
      await qc.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
      setTitle('')
      setDescription('')
    },
  })

  const patchMut = useMutation({
    mutationFn: async ({ id, body }: { id: string; body: Record<string, unknown> }) => {
      await api.patch(`/goals/${id}`, body)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['goals'] })
      await qc.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
    },
  })

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/goals/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['goals'] })
      await qc.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
    },
  })

  const err = (createMut.error as { response?: { data?: { detail?: string } } })?.response?.data?.detail

  return (
    <div className="page">
      <header className="page-header">
        <h1>Long-term health goals</h1>
        <p className="lead">
          Choose a goal archetype and describe what success looks like for you. Only one goal is active at a time for AI
          personalization.
        </p>
      </header>

      <div className="panel">
        <h2>Add a new goal</h2>
        <div className="form-grid">
          <label>
            Goal type
            <select value={goalType} onChange={(e) => setGoalType(e.target.value as GoalType)}>
              {GOAL_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Custom title <span className="muted">(optional)</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lose 8 kg by summer" />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Details
            <textarea
              className="full"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Injuries, schedule, equipment you have, dietary preferences…"
            />
          </label>
        </div>
        {typeof err === 'string' && <div className="error">{err}</div>}
        <button type="button" className="btn primary" disabled={createMut.isPending} onClick={() => createMut.mutate()}>
          {createMut.isPending ? 'Saving…' : 'Save goal'}
        </button>
      </div>

      <div className="panel">
        <h2>Your goals</h2>
        <p className="muted">Set one to Active</p>
        {goalsQuery.isLoading && <p className="muted">Loading…</p>}
        {goalsQuery.isError && <p className="error">Could not load goals.</p>}
        {goalsQuery.isSuccess && (
          <div className="blog-list">
            {goalsQuery.data!.map((g) => (
              <div key={g.id} className="blog-card">
                <h3>
                  {g.title}{' '}
                  {g.is_active ? <span className="badge">active</span> : <span className="badge" style={{ opacity: 0.6 }}>inactive</span>}
                </h3>
                <div className="blog-meta">{g.goal_type.replace(/_/g, ' ')}</div>
                {g.description && <p className="insight-block">{g.description}</p>}
                <div className="row-actions">
                  {!g.is_active && (
                    <button type="button" className="btn secondary" onClick={() => patchMut.mutate({ id: g.id, body: { is_active: true } })}>
                      Set active
                    </button>
                  )}
                  {g.is_active && (
                    <button type="button" className="btn ghost" onClick={() => patchMut.mutate({ id: g.id, body: { is_active: false } })}>
                      Deactivate
                    </button>
                  )}
                  <button type="button" className="btn danger" disabled={deleteMut.isPending} onClick={() => deleteMut.mutate(g.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
