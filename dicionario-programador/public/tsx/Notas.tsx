import { useState, useEffect, useCallback, useRef } from 'react'
import { useConfirm } from './ConfirmDialog'
import { MarkdownEditor } from './MarkdownEditor'

interface Note {
  id: string
  title: string
  content: string
  conjunto: string
}

interface Conjunto {
  id: string
  name: string
  order: number
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled'
}

async function api<T>(url: string, opts?: RequestInit): Promise<T> {
  const r = await fetch(url, opts)
  return r.json()
}

export function Notas() {
  const confirm = useConfirm()
  const [notes, setNotes] = useState<Note[]>([])
  const [conjuntos, setConjuntos] = useState<Conjunto[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedConjunto, setSelectedConjunto] = useState('')
  const [search, setSearch] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const savingRef = useRef(false)
  const [activeTab, setActiveTab] = useState<'todas' | string>('todas')
  const [showNewConjunto, setShowNewConjunto] = useState(false)
  const [newConjuntoName, setNewConjuntoName] = useState('')
  const lastTitleRef = useRef('')
  const lastBodyRef = useRef('')
  const lastIdRef = useRef('')
  const lastConjuntoRef = useRef('')

  const loadAll = useCallback(async () => {
    const [n, c] = await Promise.all([
      api<Note[]>('/api/notas'),
      api<Conjunto[]>('/api/notas/conjuntos')
    ])
    setNotes(n)
    setConjuntos(c.sort((a, b) => a.order - b.order))
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  const refreshNote = useCallback((id: string, t: string, b: string, conjunto: string) => {
    setNotes(prev => prev.map(n => n.id === id && n.conjunto === conjunto ? { ...n, title: t, content: b } : n))
  }, [])

  const saveCurrent = useCallback(async (id: string, t: string, b: string, conjunto: string) => {
    await api(`/api/notas/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: t, content: b, conjunto })
    })
    refreshNote(id, t, b, conjunto)
  }, [refreshNote])

  useEffect(() => {
    if (!selectedId) return
    if (title !== lastTitleRef.current || body !== lastBodyRef.current) {
      const timer = setTimeout(() => {
        saveCurrent(selectedId, title, body, selectedConjunto)
        lastTitleRef.current = title
        lastBodyRef.current = body
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [title, body, selectedId, selectedConjunto, saveCurrent])

  const hasChanges = selectedId && (title !== lastTitleRef.current || body !== lastBodyRef.current)

  const selectNote = async (id: string, conjunto: string) => {
    if (selectedId && hasChanges) {
      await saveCurrent(selectedId, title, body, selectedConjunto)
    }
    const note = await api<Note>(`/api/notas/${encodeURIComponent(id)}?conjunto=${encodeURIComponent(conjunto)}`)
    setSelectedId(note.id)
    setSelectedConjunto(note.conjunto)
    setTitle(note.title)
    setBody(note.content)
    lastIdRef.current = note.id
    lastTitleRef.current = note.title
    lastBodyRef.current = note.content
    lastConjuntoRef.current = note.conjunto
  }

  const handleSave = async () => {
    if (!selectedId) return
    await saveCurrent(selectedId, title, body, selectedConjunto)
    lastTitleRef.current = title
    lastBodyRef.current = body
  }

  const handleNew = async () => {
    if (selectedId && hasChanges) {
      await saveCurrent(selectedId, title, body, selectedConjunto)
    }
    const newTitle = 'Nova nota'
    const note = await api<Note>('/api/notas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle, content: '', conjunto: '' })
    })
    await loadAll()
    lastTitleRef.current = newTitle
    lastBodyRef.current = ''
    lastIdRef.current = note.id
    lastConjuntoRef.current = ''
    setSelectedId(note.id)
    setSelectedConjunto('')
    setTitle(newTitle)
    setBody('')
  }

  const handleDelete = async () => {
    if (!selectedId) return
    const note = notes.find(n => n.id === selectedId)
    const ok = await confirm(`Deletar nota "${note?.title}"?`)
    if (!ok) return
    await api(`/api/notas/${encodeURIComponent(selectedId)}?conjunto=${encodeURIComponent(selectedConjunto)}`, { method: 'DELETE' })
    setSelectedId(null)
    setSelectedConjunto('')
    setTitle('')
    setBody('')
    await loadAll()
  }

  const handleMoveToConjunto = async (targetConjunto: string) => {
    if (!selectedId) return
    await api(`/api/notas/${encodeURIComponent(selectedId)}/mover`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromConjunto: selectedConjunto, toConjunto: targetConjunto })
    })
    await loadAll()
    if (targetConjunto) {
      const moved = notes.find(n => n.id === selectedId)
      if (moved) {
        setSelectedConjunto(targetConjunto)
        lastConjuntoRef.current = targetConjunto
      }
    } else {
      setSelectedConjunto('')
      lastConjuntoRef.current = ''
    }
  }

  const handleAddConjunto = async () => {
    const name = newConjuntoName.trim()
    if (!name) return
    await api('/api/notas/conjuntos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    })
    setNewConjuntoName('')
    setShowNewConjunto(false)
    await loadAll()
  }

  const groupedNotes = () => {
    const filtered = search.trim()
      ? notes.filter(n => n.title.toLowerCase().includes(search.toLowerCase()))
      : notes

    const grouped: Record<string, Note[]> = {}
    for (const n of filtered) {
      const key = n.conjunto || '__root__'
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(n)
    }
    return grouped
  }

  const grouped = groupedNotes()
  const selected = notes.find(n => n.id === selectedId)

  return (
    <section id="tab-notas" className="tab-content active">
      <div className="tab-header">
        <h2>Bloco de Notas</h2>
      </div>
      <div className="notas-layout">
        <aside className="notas-sidebar">
          <div className="notas-input-row">
            <input type="text" id="nota-search" placeholder="Buscar nota..." autoComplete="off"
              value={search} onChange={e => setSearch(e.target.value)} />
            <button id="nota-new-btn" className="btn-primary" onClick={handleNew}>+</button>
          </div>
          <div className="notas-conjuntos">
            <div className="notas-conjuntos-header">
              <span className="notas-conjuntos-title">Conjuntos</span>
              <button className="btn-sm" onClick={() => setShowNewConjunto(v => !v)}>
                {showNewConjunto ? '✕' : '+'}
              </button>
            </div>
            {showNewConjunto && (
              <div className="notas-conjunto-form">
                <input type="text" placeholder="Nome do conjunto..." className="conjunto-input"
                  value={newConjuntoName} onChange={e => setNewConjuntoName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddConjunto()} />
              </div>
            )}
            {conjuntos.map(c => (
              <div key={c.id} className={`notas-conjunto-item${activeTab === c.id ? ' active' : ''}`}
                onClick={() => setActiveTab(c.id)}>
                <span className="conjunto-icon">▣</span>
                {c.name}
                <span className="conjunto-count">{notes.filter(n => n.conjunto === c.id).length}</span>
              </div>
            ))}
            <div className={`notas-conjunto-item${activeTab === 'todas' ? ' active' : ''}`}
              onClick={() => setActiveTab('todas')}>
              <span className="conjunto-icon">◈</span>
              Todas as notas
              <span className="conjunto-count">{notes.length}</span>
            </div>
          </div>
          <ul id="notas-list" className="notas-list">
            {Object.entries(grouped).map(([conj, list]) => {
              if (activeTab !== 'todas' && activeTab !== conj && !(activeTab === '__root__' && conj === '__root__')) return null
              return list.map(n => (
                <li key={n.id + conj} className={`nota-item${n.id === selectedId && n.conjunto === selectedConjunto ? ' active' : ''}`}
                  onClick={() => selectNote(n.id, n.conjunto)}>
                  {n.conjunto ? <span className="nota-conjunto-badge">{conjuntos.find(c => c.id === n.conjunto)?.name || n.conjunto}</span> : null}
                  <span className="nota-item-title">{n.title || 'Sem título'}</span>
                </li>
              ))
            })}
          </ul>
        </aside>
        <article className="notas-editor">
          {selectedId ? (
            <>
              <div className="nota-meta-bar">
                <input type="text" id="nota-title" placeholder="Título da nota..." className="nota-title-input"
                  value={title} onChange={e => setTitle(e.target.value)} />
                <select className="conjunto-select"
                  value={selectedConjunto}
                  onChange={e => handleMoveToConjunto(e.target.value)}>
                  <option value="">Sem conjunto</option>
                  {conjuntos.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <MarkdownEditor body={body} onBodyChange={setBody} />
              <div className="notas-actions">
                <button id="nota-save-btn" className="btn-primary" onClick={handleSave}
                  disabled={!hasChanges}>Salvar</button>
                <button id="nota-delete-btn" className="btn-danger" onClick={handleDelete}
                  disabled={!selectedId}>Deletar</button>
              </div>
            </>
          ) : (
            <div className="nota-placeholder">Selecione ou crie uma nota</div>
          )}
        </article>
      </div>
    </section>
  )
}
