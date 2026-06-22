import { useState, useEffect, useMemo } from 'react'

interface Command {
  command: string
  description: string
}

interface Section {
  name: string
  description: string
  commands: Command[]
}

export function Dicionario() {
  const [sections, setSections] = useState<Section[]>([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [newCmd, setNewCmd] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newSection, setNewSection] = useState('')

  const loadSections = () => {
    fetch('/api/dicionario')
      .then(r => r.json())
      .then(setSections)
      .catch(() => {})
  }

  useEffect(loadSections, [])

  const filtered = useMemo(() => {
    if (!search.trim()) return sections
    const q = search.toLowerCase()
    return sections
      .map(s => ({
        ...s,
        commands: s.commands.filter(c =>
          c.command.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
        )
      }))
      .filter(s => s.commands.length > 0)
  }, [sections, search])

  const colors = ['#fab283', '#9d7cd8', '#7cc9d8', '#d89d7c', '#7cd8a3', '#d87ca3', '#d8c47c', '#7ca3d8', '#c47cd8', '#7cd8c4']

  const handleAddCommand = async () => {
    if (!newCmd.trim() || !newDesc.trim() || !newSection.trim()) return
    await fetch('/api/dicionario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: newCmd.trim(), description: newDesc.trim(), section: newSection.trim() })
    })
    setNewCmd('')
    setNewDesc('')
    setShowForm(false)
    loadSections()
  }

  return (
    <section id="tab-dicionario" className="tab-content active">
      <div className="tab-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <h2>Dicionário de Comandos</h2>
          <button className="btn-primary" onClick={() => setShowForm(v => !v)} style={{ fontSize: '0.85rem' }}>
            {showForm ? 'Cancelar' : '+ Novo Comando'}
          </button>
        </div>
        {showForm && (
          <div className="add-cmd-form" style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="text" placeholder="Comando..." className="cmd-input"
              value={newCmd} onChange={e => setNewCmd(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddCommand()} />
            <input type="text" placeholder="Descrição..." className="cmd-input"
              value={newDesc} onChange={e => setNewDesc(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddCommand()} />
            <select className="cmd-select" value={newSection} onChange={e => setNewSection(e.target.value)}>
              <option value="">Selecione a categoria</option>
              {sections.map(s => (
                <option key={s.name} value={s.name}>{s.name}</option>
              ))}
            </select>
            <button className="btn-primary" onClick={handleAddCommand}>Adicionar</button>
          </div>
        )}
        <div className="search-box" style={{ marginTop: showForm ? 8 : 0 }}>
          <input type="text" id="search-input" placeholder="Buscar comando..." autoComplete="off"
            value={search} onChange={e => setSearch(e.target.value)} />
          <span className="search-icon">⌕</span>
        </div>
      </div>
      <div id="dicionario-content" className="content-area">
        {filtered.map((s, i) => (
          <div key={s.name} className="category-card">
            <div className="category-header">
              <span className="cat-dot" style={{ background: colors[i % colors.length] }} />
              {s.name}
            </div>
            {s.description && <div className="category-description">{s.description}</div>}
            {s.commands.map(c => (
              <div key={c.command} className="command-row" onClick={() => navigator.clipboard.writeText(c.command)}>
                <code className="command-code">
                  <span className="cmd-arrow" style={{ color: colors[i % colors.length] }}>→</span>
                  {c.command}
                </code>
                <span className="command-desc">{c.description}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
