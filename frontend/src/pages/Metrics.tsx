import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { api } from '../api/client'
import type { HealthMetric } from '../types'
import './Page.css'

type FormState = {
  entry_date: string
  weight_kg: string
  calories: string
  sleep_hours: string
  steps: string
  notes: string
}

const emptyForm = (): FormState => ({
  entry_date: new Date().toISOString().slice(0, 10),
  weight_kg: '',
  calories: '',
  sleep_hours: '',
  steps: '',
  notes: '',
})

function toNum(s: string): number | null {
  const t = s.trim()
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

export function Metrics() {
  const qc = useQueryClient()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editing, setEditing] = useState<HealthMetric | null>(null)

  const metricsQuery = useQuery({
    queryKey: ['metrics'],
    queryFn: async () => {
      const { data } = await api.get<HealthMetric[]>('/metrics')
      return data
    },
  })

  const createMut = useMutation({
    mutationFn: async () => {
      await api.post('/metrics', {
        entry_date: form.entry_date,
        weight_kg: toNum(form.weight_kg),
        calories: toNum(form.calories) != null ? Math.round(toNum(form.calories)!) : null,
        sleep_hours: toNum(form.sleep_hours),
        steps: toNum(form.steps) != null ? Math.round(toNum(form.steps)!) : null,
        notes: form.notes.trim() || null,
      })
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['metrics'] })
      await qc.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
      setForm(emptyForm())
    },
  })

  const updateMut = useMutation({
    mutationFn: async () => {
      if (!editing) return
      await api.patch(`/metrics/${editing.id}`, {
        weight_kg: toNum(form.weight_kg),
        calories: toNum(form.calories) != null ? Math.round(toNum(form.calories)!) : null,
        sleep_hours: toNum(form.sleep_hours),
        steps: toNum(form.steps) != null ? Math.round(toNum(form.steps)!) : null,
        notes: form.notes.trim() || null,
      })
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['metrics'] })
      await qc.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
      setEditing(null)
      setForm(emptyForm())
    },
  })

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/metrics/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['metrics'] })
      await qc.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
    },
  })

  const rows = useMemo(() => [...(metricsQuery.data ?? [])].sort((a, b) => b.entry_date.localeCompare(a.entry_date)), [metricsQuery.data])

  function startEdit(m: HealthMetric) {
    setEditing(m)
    setForm({
      entry_date: m.entry_date,
      weight_kg: m.weight_kg != null ? String(m.weight_kg) : '',
      calories: m.calories != null ? String(m.calories) : '',
      sleep_hours: m.sleep_hours != null ? String(m.sleep_hours) : '',
      steps: m.steps != null ? String(m.steps) : '',
      notes: m.notes ?? '',
    })
  }

  const err =
    (createMut.error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
    (updateMut.error as { response?: { data?: { detail?: string } } })?.response?.data?.detail

  return (
    <div className="page">
      <header className="page-header">
        <h1>Daily health metrics</h1>
        <p className="lead">Log and edit weight, calories, sleep, and steps. One entry per calendar day.</p>
      </header>

      <div className="panel">
        <h2>{editing ? `Edit entry — ${editing.entry_date}` : 'Add entry'}</h2>
        <div className="form-grid">
          <label>
            Date
            <input
              type="date"
              value={form.entry_date}
              onChange={(e) => setForm((f) => ({ ...f, entry_date: e.target.value }))}
              disabled={!!editing}
            />
          </label>
          <label>
            Weight (kg)
            <input inputMode="decimal" value={form.weight_kg} onChange={(e) => setForm((f) => ({ ...f, weight_kg: e.target.value }))} />
          </label>
          <label>
            Calories
            <input inputMode="numeric" value={form.calories} onChange={(e) => setForm((f) => ({ ...f, calories: e.target.value }))} />
          </label>
          <label>
            Sleep (hours)
            <input inputMode="decimal" value={form.sleep_hours} onChange={(e) => setForm((f) => ({ ...f, sleep_hours: e.target.value }))} />
          </label>
          <label>
            Steps
            <input inputMode="numeric" value={form.steps} onChange={(e) => setForm((f) => ({ ...f, steps: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Notes
            <input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          </label>
        </div>
        {typeof err === 'string' && <div className="error">{err}</div>}
        <div className="row-actions">
          {editing ? (
            <>
              <button type="button" className="btn primary" disabled={updateMut.isPending} onClick={() => updateMut.mutate()}>
                {updateMut.isPending ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setEditing(null)
                  setForm(emptyForm())
                }}
              >
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="btn primary" disabled={createMut.isPending} onClick={() => createMut.mutate()}>
              {createMut.isPending ? 'Saving…' : 'Add metric'}
            </button>
          )}
        </div>
      </div>

      <div className="panel">
        <h2>History</h2>
        {metricsQuery.isLoading && <p className="muted">Loading…</p>}
        {metricsQuery.isError && <p className="error">Could not load metrics.</p>}
        {metricsQuery.isSuccess && (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Weight</th>
                  <th>Calories</th>
                  <th>Sleep</th>
                  <th>Steps</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td>{m.entry_date}</td>
                    <td>{m.weight_kg ?? '—'}</td>
                    <td>{m.calories ?? '—'}</td>
                    <td>{m.sleep_hours ?? '—'}</td>
                    <td>{m.steps ?? '—'}</td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn secondary" onClick={() => startEdit(m)}>
                          Edit
                        </button>
                        <button type="button" className="btn danger" disabled={deleteMut.isPending} onClick={() => deleteMut.mutate(m.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
