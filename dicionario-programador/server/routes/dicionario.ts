import { Router } from 'express'
import { readDictionary, appendCommandToDictionary } from '../utils/md.js'

export const dicionarioRouter = Router()

dicionarioRouter.get('/', (req, res) => {
  try {
    const sections = readDictionary()
    const query = (req.query.q as string || '').toLowerCase().trim()

    if (!query) {
      return res.json(sections)
    }

    const filtered = sections.map(s => ({
      ...s,
      commands: s.commands.filter(c =>
        c.command.toLowerCase().includes(query) ||
        c.description.toLowerCase().includes(query)
      )
    })).filter(s => s.commands.length > 0)

    res.json(filtered)
  } catch (err) {
    res.status(500).json({ error: 'Erro ao ler dicionário' })
  }
})

dicionarioRouter.get('/categorias', (_req, res) => {
  try {
    const sections = readDictionary()
    res.json(sections.map(s => s.name))
  } catch (err) {
    res.status(500).json({ error: 'Erro ao ler categorias' })
  }
})

dicionarioRouter.post('/', (req, res) => {
  try {
    const { command, description, section } = req.body
    if (!command || !description || !section) {
      return res.status(400).json({ error: 'command, description e section são obrigatórios' })
    }
    appendCommandToDictionary(command, description, section)
    res.status(201).json({ message: 'Comando adicionado' })
  } catch (err) {
    res.status(500).json({ error: 'Erro ao adicionar comando' })
  }
})
