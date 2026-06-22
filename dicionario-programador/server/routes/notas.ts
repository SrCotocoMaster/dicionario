import { Router } from 'express'
import { listNotes, readNote, writeNote, deleteNote, moveNote, readConjuntos, addConjunto, renameConjunto, deleteConjunto } from '../utils/md.js'

export const notasRouter = Router()

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled'
}

notasRouter.get('/conjuntos', (_req, res) => {
  try {
    res.json(readConjuntos())
  } catch (err) {
    res.status(500).json({ error: 'Erro ao listar conjuntos' })
  }
})

notasRouter.post('/conjuntos', (req, res) => {
  try {
    const { name } = req.body
    if (!name || !name.trim()) return res.status(400).json({ error: 'Nome é obrigatório' })
    const c = addConjunto(name.trim())
    res.status(201).json(c)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao criar conjunto' })
  }
})

notasRouter.put('/conjuntos/:id', (req, res) => {
  try {
    const { name } = req.body
    if (!name || !name.trim()) return res.status(400).json({ error: 'Nome é obrigatório' })
    const c = renameConjunto(req.params.id, name.trim())
    if (!c) return res.status(404).json({ error: 'Conjunto não encontrado' })
    res.json(c)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao renomear conjunto' })
  }
})

notasRouter.delete('/conjuntos/:id', (req, res) => {
  try {
    const ok = deleteConjunto(req.params.id)
    if (!ok) return res.status(404).json({ error: 'Conjunto não encontrado' })
    res.json({ message: 'Conjunto removido' })
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover conjunto' })
  }
})

notasRouter.get('/', (_req, res) => {
  try {
    const { conjunto } = _req.query as { conjunto?: string }
    const notes = listNotes(conjunto || undefined)
    res.json(notes)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao listar notas' })
  }
})

notasRouter.get('/:id', (req, res) => {
  try {
    const { conjunto } = req.query as { conjunto?: string }
    const note = readNote(req.params.id, conjunto || undefined)
    if (!note) return res.status(404).json({ error: 'Nota não encontrada' })
    res.json(note)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao ler nota' })
  }
})

notasRouter.post('/', (req, res) => {
  try {
    const { title, content, conjunto } = req.body
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Título é obrigatório' })
    }
    let id = slugify(title)
    const existing = listNotes()
    if (existing.some(n => n.id === id)) {
      id = id + '-' + Date.now().toString(36)
    }
    const note = writeNote(id, title.trim(), content || '', conjunto || '')
    res.status(201).json(note)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao criar nota' })
  }
})

notasRouter.put('/:id', (req, res) => {
  try {
    const { title, content, conjunto } = req.body
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Título é obrigatório' })
    }
    const note = writeNote(req.params.id, title.trim(), content || '', conjunto || '')
    res.json(note)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar nota' })
  }
})

notasRouter.put('/:id/mover', (req, res) => {
  try {
    const { fromConjunto, toConjunto } = req.body
    const note = moveNote(req.params.id, fromConjunto || '', toConjunto || '')
    if (!note) return res.status(404).json({ error: 'Nota não encontrada' })
    res.json(note)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao mover nota' })
  }
})

notasRouter.delete('/:id', (req, res) => {
  try {
    const { conjunto } = req.query as { conjunto?: string }
    deleteNote(req.params.id, conjunto || undefined)
    res.json({ message: 'Nota removida' })
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover nota' })
  }
})
