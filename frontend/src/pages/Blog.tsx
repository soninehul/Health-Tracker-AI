import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { BlogEntry } from '../types'
import './Page.css'

export function Blog() {
  const qc = useQueryClient()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [editing, setEditing] = useState<BlogEntry | null>(null)

  const blogQuery = useQuery({
    queryKey: ['blog'],
    queryFn: async () => {
      const { data } = await api.get<BlogEntry[]>('/blog')
      return data
    },
  })

  const saveMut = useMutation({
    mutationFn: async () => {
      if (editing) {
        await api.patch(`/blog/${editing.id}`, {
          title: title.trim(),
          content: content.trim(),
          entry_date: entryDate,
        })
      } else {
        await api.post('/blog', {
          title: title.trim(),
          content: content.trim(),
          entry_date: entryDate,
        })
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['blog'] })
      setEditing(null)
      setTitle('')
      setContent('')
      setEntryDate(new Date().toISOString().slice(0, 10))
    },
  })

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/blog/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['blog'] })
    },
  })

  function startEdit(e: BlogEntry) {
    setEditing(e)
    setTitle(e.title)
    setContent(e.content)
    setEntryDate(e.entry_date)
  }

  const err = (saveMut.error as { response?: { data?: { detail?: string } } })?.response?.data?.detail

  return (
    <div className="page">
      <header className="page-header">
        <h1>Wellness journal</h1>
        <p className="lead">
          Capture how you felt, what you ate, workouts, stress, and wins. The AI reads themes alongside your metrics when
          generating summaries.
        </p>
      </header>

      <div className="panel">
        <h2>{editing ? 'Edit journal entry' : 'New journal entry'}</h2>
        <div className="form-grid">
          <label>
            Date
            <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short headline for the day" />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Entry
            <textarea className="full" value={content} onChange={(e) => setContent(e.target.value)} />
          </label>
        </div>
        {typeof err === 'string' && <div className="error">{err}</div>}
        <div className="row-actions">
          <button type="button" className="btn primary" disabled={saveMut.isPending} onClick={() => saveMut.mutate()}>
            {saveMut.isPending ? 'Saving…' : editing ? 'Update entry' : 'Publish entry'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setEditing(null)
                setTitle('')
                setContent('')
                setEntryDate(new Date().toISOString().slice(0, 10))
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="panel">
        <h2>Archive</h2>
        {blogQuery.isLoading && <p className="muted">Loading…</p>}
        {blogQuery.isError && <p className="error">Could not load journal.</p>}
        {blogQuery.isSuccess && (
          <div className="blog-list">
            {blogQuery.data!.map((e) => (
              <article key={e.id} className="blog-card">
                <h3>{e.title}</h3>
                <div className="blog-meta">{e.entry_date}</div>
                <div className="insight-block">{e.content}</div>
                <div className="row-actions">
                  <button type="button" className="btn secondary" onClick={() => startEdit(e)}>
                    Edit
                  </button>
                  <button type="button" className="btn danger" disabled={deleteMut.isPending} onClick={() => deleteMut.mutate(e.id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
